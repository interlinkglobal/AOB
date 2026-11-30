"""Author the first-person M4A1 ready pose in weapon-local metres."""
import math
import sys
from pathlib import Path

import bpy
from mathutils import Vector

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

def loft(name, rings, mat, sides=16, folds=0, cuff_start=None):
    centers = [point(row[:3]) for row in rings]
    verts = []
    faces = []
    for i, (center, ring) in enumerate(zip(centers, rings)):
        tangent = (centers[min(i + 1, len(rings) - 1)] - centers[max(0, i - 1)]).normalized()
        width = tangent.cross(Vector((0, 0, 1)))
        if width.length < .03:
            width = tangent.cross(Vector((1, 0, 0)))
        width.normalize()
        depth = tangent.cross(width).normalized()
        for j in range(sides):
            angle = math.tau * j / sides
            wrinkle = 1 + folds * math.sin(3 * angle + i * 1.7) * math.cos(5 * angle - i)
            verts.append(center + wrinkle * (width * (math.cos(angle) * ring[3]) + depth * (math.sin(angle) * ring[4])))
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

def hand(name, palm_rings, fingers):
    parts = [loft(name, palm_rings, skin)]
    for index, chain in enumerate(fingers):
        parts.append(loft(name + ' digit ' + str(index + 1), chain, skin, 10))
    bpy.ops.object.select_all(action='DESELECT')
    for part in parts:
        part.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    obj = parts[0]
    remesh = obj.modifiers.new('Continuous hand surface', 'REMESH')
    remesh.mode = 'VOXEL'
    remesh.voxel_size = .0025
    remesh.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    smooth = obj.modifiers.new('Soften knuckle transitions', 'SMOOTH')
    smooth.factor = .35
    smooth.iterations = 2
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    decimate = obj.modifiers.new('Reduce hand tessellation', 'DECIMATE')
    decimate.ratio = .22
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    obj.data.validate(verbose=True)
    obj.data.update()
    return obj

left_wrist = (-.090, .048, -.2098)
right_wrist = (.0251, .06, .1223)
left_sleeve = loft('Support sleeve', [
    (-.35,-.22,.20,.086,.064),(-.31,-.19,.12,.080,.062),
    (-.27,-.16,.053,.073,.061),(-.24,-.135,.015,.075,.060),
    (-.222,-.11,-.022,.068,.060),(-.20,-.074,-.068,.063,.053),
    (-.175,-.038,-.107,.057,.048),(-.154,-.005,-.135,.051,.043),
    (-.127,.012,-.158,.046,.035),(-.109,.026,-.184,.037,.028),
    (-.099,.038,-.199,.030,.024), (*left_wrist,.028,.022),
    (-.087,.049,-.212,.027,.021),
], cloth, sides=24, folds=.075, cuff_start=9)
right_sleeve = loft('Firing sleeve', [
    (.23,-.34,.30,.075,.057),(.20,-.28,.25,.068,.054),
    (.161,-.218,.216,.061,.049),(.128,-.163,.19,.058,.045),
    (.104,-.114,.172,.051,.041),(.080,-.071,.155,.046,.037),
    (.061,-.032,.141,.041,.032),(.042,.009,.132,.037,.028),
    (.033,.044,.128,.030,.023), (*right_wrist,.026,.021),
    (.023,.059,.118,.025,.020),
], cloth, sides=24, folds=.075, cuff_start=7)

# Sculpt the fingers individually so their terminal segments remain visible
# along the handguard instead of merging into the palm silhouette.
support_digits = []
for z, height, width in ((-.249,.075,.010), (-.226,.078,.010),
                         (-.204,.073,.009), (-.184,.066,.008)):
    support_digits.append([
        (-.027,.033,z,width,.010),(-.009,.032,z+.008,width,.010),
        (.013,.037,z+.018,width,.009),(.039,height-.032,z+.032,width*.8,.008),
        (.050,height-.025,z+.036,width*.7,.006),(.047,height-.018,z+.039,.004,.004),
    ])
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

# The wrist and cuff move as a pair. Sculpt the palm and digits in their
# final authored positions relative to the existing rifle mesh.
rear_grip_offset = point((-.033, -.027, -.053))
for vertex in right_sleeve.data.vertices:
    vertex.co += rear_grip_offset
firing_digits = []
for y, z, width in ((-.022,.022,.010),(-.043,.029,.009),(-.061,.038,.008)):
    firing_digits.append([
        (-.035,y,z+.017,width,.009),(-.041,y-.004,z+.003,width,.009),
        (-.032,y-.003,z-.006,width,.008),(-.017,y,z-.006,width*.8,.006),
        (-.009,y+.004,z-.003,.004,.004),
    ])
firing_digits.extend([
    [(-.031,-.006,.032,.010,.009),(-.036,.006,.020,.009,.008),
     (-.034,.013,.003,.008,.007),(-.028,.015,-.013,.007,.006),
     (-.024,.015,-.019,.004,.004)],
    [(-.012,.021,.068,.013,.010),(.001,.023,.062,.012,.009),
     (.011,.015,.051,.010,.008),(.016,.007,.042,.007,.006),
     (.014,.001,.038,.004,.004)],
])
right_hand = hand('Firing hand', [
    (-.008,.033,.069,.020,.016),(-.020,.019,.060,.024,.017),
    (-.030,-.004,.051,.028,.017),(-.032,-.031,.048,.028,.017),
    (-.030,-.052,.049,.022,.014),(-.026,-.063,.050,.010,.009),
], firing_digits)
# Preserve the cuff join and turn the visible back of the hand slightly
# toward the review camera as it approaches the grip.
for vertex in right_hand.data.vertices:
    weight = min(1, max(0, (.033 - vertex.co.z) / .050))
    vertex.co += point((-.026, .029, .024)) * weight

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
    ('Firing', (.23,-.34,.30), right_wrist),
):
    forearm = rig_data.edit_bones.new(name + 'Forearm')
    offset = rear_grip_offset if name == 'Firing' else Vector((0, 0, 0))
    forearm.head, forearm.tail, forearm.parent = point(shoulder) + offset, point(wrist) + offset, root
    palm = rig_data.edit_bones.new(name + 'Hand')
    palm.head = point(wrist) + offset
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
rig.animation_data.action.name = 'M4A1_Ready'
bpy.context.scene.frame_set(1)
output = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
bpy.ops.wm.save_as_mainfile(filepath=str(output.with_suffix('.blend')))
bpy.ops.export_scene.gltf(filepath=str(output), export_format='GLB', export_animations=True)
