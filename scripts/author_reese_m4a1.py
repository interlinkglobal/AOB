"""Author the first-person M4A1 ready pose in weapon-local metres."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def point(xyz):
    x, y, z = xyz
    return Vector((x, -z, y))

def material(name, color, roughness):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*color, 1)
    mat.use_nodes = True
    shader = mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Roughness'].default_value = roughness
    return mat

cloth = material('Reese charcoal twill', (.055, .061, .067), .89)
cuff = material('Reese ribbed cuff', (.035, .039, .046), .94)
skin = material('Reese warm skin', (.43, .235, .143), .71)

def loft(name, rings, mat, sides=16, folds=0, cuff_start=None, squared_cuff=False):
    centers = [point(row[:3]) for row in rings]
    verts = []
    faces = []
    for i, (center, ring) in enumerate(zip(centers, rings)):
        tangent = (centers[min(i + 1, len(rings) - 1)] - centers[max(0, i - 1)]).normalized()
        at_squared_cuff = squared_cuff and i >= cuff_start
        if at_squared_cuff:
            tangent = (centers[-1] - centers[cuff_start]).normalized()
        width = tangent.cross(Vector((0, 0, 1)))
        if width.length < .03:
            width = tangent.cross(Vector((1, 0, 0)))
        width.normalize()
        depth = tangent.cross(width).normalized()
        for j in range(sides):
            angle = math.tau * j / sides
            wrinkle = 1 + folds * math.sin(3 * angle + i * 1.7) * math.cos(5 * angle - i)
            x, y = math.cos(angle), math.sin(angle)
            if at_squared_cuff:
                x, y = (math.copysign(abs(v) ** .68, v) for v in (x, y))
                wrinkle = 1
            verts.append(center + wrinkle * (width * (x * ring[3]) + depth * (y * ring[4])))
    for i in range(len(rings) - 1):
        for j in range(sides):
            a = i * sides + j
            b = i * sides + (j + 1) % sides
            faces.append((a, b, b + sides, a + sides))
    faces.extend((tuple(reversed(range(sides))), tuple(range(len(verts) - sides, len(verts)))))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    if cuff_start is not None:
        mesh.materials.append(cuff)
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        if cuff_start is not None and cuff_start * sides <= polygon.index < (len(rings) - 1) * sides:
            polygon.material_index = 1
    return obj

def digit_rings(chain):
    """Keep joint bulges, narrow creases and rounded tips in the export."""
    rings = [chain[0]]
    for index, joint in enumerate(chain[1:-1], start=1):
        previous, following = chain[index - 1], chain[index + 1]
        before = tuple(a + (b - a) * .78 for a, b in zip(previous, joint))
        after = tuple(a + (b - a) * .22 for a, b in zip(joint, following))
        rings.append((*before[:3], before[3] * .91, before[4] * .88))
        rings.append((*joint[:3], joint[3] * 1.07, joint[4] * 1.05))
        rings.append(after)
    terminal = chain[-1]
    tip = tuple(a + (b - a) * .85 for a, b in zip(chain[-2], terminal))
    rings.extend((tip, (*terminal[:3], terminal[3] * .72, terminal[4] * .72)))
    return rings

def hand(name, palm_rings, fingers):
    parts = [loft(name, palm_rings, skin)]
    for index, chain in enumerate(fingers):
        parts.append(loft(name + ' digit ' + str(index + 1), digit_rings(chain), skin, 14))
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = parts[0]
    remesh = obj.modifiers.new('Continuous hand surface', 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = .0018
    remesh.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    smooth = obj.modifiers.new('Soften knuckle transitions', 'SMOOTH')
    smooth.factor = .35
    smooth.iterations = 2
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    decimate = obj.modifiers.new('Reduce hand tessellation', 'DECIMATE')
    decimate.ratio = .16
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    obj.data.validate(verbose=True)
    obj.data.update()
    return obj

left_wrist = (-.090, .048, -.2098)
right_wrist = (-.006, .027, .068)
left_sleeve = loft('Support sleeve', [
    (-.35,-.22,.20,.086,.064),(-.31,-.19,.12,.080,.062),
    (-.27,-.16,.053,.073,.061),(-.24,-.135,.015,.075,.060),
    (-.222,-.11,-.022,.068,.060),(-.20,-.074,-.068,.063,.053),
    (-.175,-.038,-.107,.057,.048),(-.154,-.005,-.135,.051,.043),
    (-.127,.012,-.158,.046,.035),(-.109,.026,-.184,.037,.028),
    (-.099,.038,-.199,.030,.024),(-.086,.044,-.209,.032,.028),
    (-.078,.044,-.211,.035,.034),(-.073,.044,-.213,.035,.034),
], cloth, sides=24, folds=.075, cuff_start=9, squared_cuff=True)
right_sleeve = loft('Firing sleeve', [
    (.198,-.375,.247,.075,.057),(.171,-.307,.217,.068,.054),
    (.133,-.244,.185,.061,.049),(.105,-.194,.159,.056,.043),
    (.079,-.145,.139,.049,.037),(.057,-.107,.121,.043,.032),
    (.026,-.055,.095,.036,.027),(.010,-.015,.079,.029,.022),
    (.001,.012,.073,.026,.020),(*right_wrist,.025,.019),
], cloth, sides=24, folds=.075, cuff_start=7)

# Sculpt the fingers individually so their terminal segments remain visible
# along the handguard instead of merging into the palm silhouette.
mpx9 = '--mpx9' in sys.argv[sys.argv.index('--') + 2:]
support_digits = []
for z, height, width in ((-.249,.075,.010), (-.226,.078,.010),
                         (-.204,.073,.009), (-.184,.066,.008)):
    support_digits.append([
        (-.027,.033,z,width,.010),(-.009,.032,z+.008,width,.010),
        (.013,.037,z+.018,width,.009),(.039,height-.032,z+.032,width*.8,.008),
        (.050,height-.025,z+.036,width*.7,.006),(.047,height-.018,z+.039,.004,.004),
    ])
if mpx9:
    for chain in support_digits:
        for index, (x, y, z, width, depth) in enumerate(chain[3:], start=3):
            chain[index] = (x - .011 * (index - 2), y + .009 * (index - 2), z - .005 * (index - 2), width, depth)
support_digits.append([
    (-.061,.054,-.228,.014,.012),(-.049,.070,-.243,.012,.010),
    (-.036,.082,-.253,.011,.009),(-.029,.091,-.260,.009,.007),
    (-.023,.092,-.266,.005,.005),
])
left_hand = hand('Support hand', [
    (*left_wrist,.023,.017),(-.066,.043,-.215,.030,.020),
    (-.050,.038,-.213,.037,.019),(-.030,.033,-.207,.037,.017),
    (-.014,.033,-.204,.034,.013),
], support_digits)

# Author the wrist and the broad back of the hand as one continuous silhouette.
# The knuckle bulge approaches the receiver while the sleeve stays below it.
firing_digits = []
for y, z, width in ((-.013,.031,.010),(-.033,.037,.009),(-.052,.044,.008)):
    firing_digits.append([
        (-.043,y,z+.018,width,.010),(-.041,y-.003,z+.004,width,.009),
        (-.029,y-.004,z-.008,width,.008),(-.012,y,z-.010,width*.8,.006),
        (.004,y+.004,z-.006,.004,.004),
    ])
firing_digits.extend([
    [(-.034,.020,.058,.011,.009),(-.036,.025,.046,.010,.008),
     (-.029,.027,.031,.008,.007),(-.022,.027,.020,.007,.006),
     (-.018,.026,.016,.004,.004)],
    [(-.013,.016,.081,.013,.010),(.000,.023,.073,.010,.008),
     (.009,.017,.065,.008,.007),(.011,.011,.058,.005,.005)],
])
right_hand = hand('Firing hand', [
    (*right_wrist,.019,.015),(-.011,.026,.071,.021,.016),
    (-.019,.020,.073,.025,.018),(-.028,.017,.071,.029,.021),
    (-.034,.012,.060,.035,.023),(-.040,.006,.048,.030,.021),
    (-.042,-.011,.039,.024,.017),(-.039,-.025,.037,.013,.012),
], firing_digits)

# Retarget the released meshes in the authoring scene. Rotate around the
# contact patch so the finger stack follows the MPX-9's upright foregrip.
def reposition_support(mesh, pivot, rotation, displacement, sleeve=False):
    for vertex in mesh.data.vertices:
        posed = pivot + rotation @ (vertex.co - pivot) + displacement
        # Keep the shoulder fixed and carry the cuff with the wrist.
        weight = min(1, max(0, (vertex.co.y + .04) / .20)) if sleeve else 1
        vertex.co = vertex.co.lerp(posed, weight)

if mpx9:
    pivot = point((0, .036, -.209))
    rotation = Quaternion(Vector((1, 0, 0)), math.radians(84))
    displacement = point((-.006, -.024, -.013))
    reposition_support(left_hand, pivot, rotation, displacement)
    reposition_support(left_sleeve, pivot, rotation, displacement, sleeve=True)
    wrist = pivot + rotation @ (point(left_wrist) - pivot) + displacement
    left_wrist = (wrist.x, wrist.z, -wrist.y)

    # The rear grips have near-identical profiles. Move the existing hand
    # and cuff together to the slightly different MPX-9 mount.
    displacement = point((0, -.002, .003))
    for vertex in right_hand.data.vertices:
        vertex.co += displacement
    for vertex in right_sleeve.data.vertices:
        weight = min(1, max(0, (vertex.co.z + .145) / .13))
        vertex.co += displacement * weight
    right_wrist = (right_wrist[0], right_wrist[1] - .002, right_wrist[2] + .003)

rig_data = bpy.data.armatures.new('ReeseFirstPersonSkeleton')
rig = bpy.data.objects.new('ReeseFirstPersonRig', rig_data)
bpy.context.collection.objects.link(rig)
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
root = rig_data.edit_bones.new('ViewmodelRoot')
root.head = (0,0,0)
root.tail = (0,0,.1)
for name, shoulder, wrist in (
    ('Support', (-.35,-.22,.20), left_wrist),
    ('Firing', (.198,-.375,.247), right_wrist),
):
    forearm = rig_data.edit_bones.new(name + 'Forearm')
    forearm.head, forearm.tail, forearm.parent = point(shoulder), point(wrist), root
    palm = rig_data.edit_bones.new(name + 'Hand')
    palm.head = point(wrist)
    palm.tail = palm.head + Vector((0,.065,0))
    palm.parent = forearm
bpy.ops.object.mode_set(mode='OBJECT')
for obj, bone in ((left_sleeve,'SupportForearm'), (left_hand,'SupportHand'),
                  (right_sleeve,'FiringForearm'), (right_hand,'FiringHand')):
    obj.parent = rig
    group = obj.vertex_groups.new(name=bone)
    group.add(list(range(len(obj.data.vertices))), 1.0, 'REPLACE')
    modifier = obj.modifiers.new('Viewmodel skin', 'ARMATURE')
    modifier.object = rig

socket = bpy.data.objects.new('WeaponSocket', None)
socket.parent = rig
bpy.context.collection.objects.link(socket)
for pose_bone in rig.pose.bones:
    pose_bone.rotation_mode = 'QUATERNION'
    for frame in (1, 2):
        pose_bone.keyframe_insert(data_path='rotation_quaternion', frame=frame)
rig.animation_data.action.name = 'MPX9_Ready' if mpx9 else 'M4A1_Ready'
bpy.context.scene.frame_set(1)
output = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
bpy.ops.wm.save_as_mainfile(filepath=str(output.with_suffix('.blend')))
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', export_animations=True)
