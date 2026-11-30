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
    remesh.voxel_size = .004
    remesh.use_smooth_shade = True
    bpy.ops.object.modifier_apply(modifier=remesh.name)
    smooth = obj.modifiers.new('Soften knuckle transitions', 'SMOOTH')
    smooth.factor = .55
    smooth.iterations = 3
    bpy.ops.object.modifier_apply(modifier=smooth.name)
    decimate = obj.modifiers.new('Reduce hand tessellation', 'DECIMATE')
    decimate.ratio = .28
    bpy.ops.object.modifier_apply(modifier=decimate.name)
    obj.data.validate(verbose=True)
    obj.data.update()
    return obj

left_wrist = (-.1, .0734, -.2098)
right_wrist = (.0251, .06, .1223)
left_sleeve = loft('Support sleeve', [
    (-.35,-.22,.20,.086,.064),(-.31,-.19,.12,.080,.062),
    (-.27,-.16,.053,.073,.061),(-.24,-.135,.015,.075,.060),
    (-.222,-.11,-.022,.068,.060),(-.20,-.074,-.068,.063,.053),
    (-.175,-.038,-.107,.057,.048),(-.154,-.005,-.135,.051,.043),
    (-.135,.022,-.158,.048,.038),(-.116,.050,-.184,.041,.031),
    (-.108,.065,-.201,.037,.028), (*left_wrist,.035,.025),
    (-.095,.072,-.214,.034,.024),
], cloth, sides=24, folds=.075, cuff_start=9)
right_sleeve = loft('Firing sleeve', [
    (.23,-.34,.30,.075,.057),(.20,-.28,.25,.068,.054),
    (.161,-.218,.216,.061,.049),(.128,-.163,.19,.058,.045),
    (.104,-.114,.172,.051,.041),(.080,-.071,.155,.046,.037),
    (.061,-.032,.141,.041,.032),(.042,.009,.132,.037,.028),
    (.033,.044,.128,.034,.026), (*right_wrist,.032,.024),
    (.023,.059,.118,.031,.024),
], cloth, sides=24, folds=.075, cuff_start=7)

support_digits = []
for z in (-.250, -.226, -.202, -.179):
    support_digits.append([
        (-.029,.033,z,.010,.009),(-.005,.034,z-.004,.009,.008),
        (.016,.048,z-.008,.010,.009),(.028,.069,z-.010,.008,.008),
        (.026,.085,z-.012,.004,.004),
    ])
support_digits.append([
    (-.060,.062,-.244,.015,.013),(-.041,.078,-.261,.014,.012),
    (-.027,.094,-.274,.011,.010),(-.014,.098,-.283,.004,.004),
])
# Separate the knuckle silhouettes while keeping the palm under the front assembly.
left_hand = hand('Support hand', [
    (*left_wrist,.027,.019),(-.082,.061,-.219,.032,.021),
    (-.064,.045,-.221,.036,.018),(-.043,.036,-.220,.039,.018),
    (-.023,.034,-.219,.035,.013),
], support_digits)

firing_digits = []
for i, y in enumerate((.017, -.002, -.021)):
    z = .048 + .012 * i
    firing_digits.append([
        (.027,y,z+.020,.011,.010),(.016,y-.005,z,.010,.009),
        (.002,y-.004,z-.005,.009,.008),(-.013,y,z+.004,.004,.004),
    ])
firing_digits.extend([
    [(.030,.038,.058,.011,.010),(.029,.043,.031,.010,.009),
     (.024,.044,.011,.008,.007),(.018,.040,.001,.004,.004)],
    [(.018,.067,.094,.015,.013),(.003,.061,.080,.013,.011),
     (-.013,.050,.067,.010,.009),(-.018,.038,.059,.004,.004)],
])
right_hand = hand('Firing hand', [
    (*right_wrist,.022,.017),(.025,.045,.098,.027,.017),
    (.027,.025,.079,.030,.018),(.027,.007,.065,.029,.017),
    (.024,-.006,.058,.018,.013),
], firing_digits)

# Seat the authored rear hand and sleeve farther inboard and forward,
# separating their projected silhouette from the stock.
rear_grip_offset = point((-.033, -.027, -.053))
for rear_mesh in (right_sleeve, right_hand):
    for vertex in rear_mesh.data.vertices:
        vertex.co += rear_grip_offset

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
