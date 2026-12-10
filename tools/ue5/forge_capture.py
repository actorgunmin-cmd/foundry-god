# UE 5.8 headless "3D Skill Forge" diorama: Lumen GI + emissive crystals + volumetric fog,
# captured with SceneCapture2D (FinalColor) and a HighResShot from a CineCamera.
import unreal, os, time, math, traceback

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")
LOG = os.path.join(OUT, "forge_log.txt")
T0 = time.time()

def log(msg):
    with open(LOG, "a", encoding="utf-8") as f:
        f.write("[%7.1fs] %s\n" % (time.time() - T0, msg))
    unreal.log("FORGE: " + str(msg))

W, H = 1280, 768
actor_sub = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
level_sub = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
mel = unreal.MaterialEditingLibrary
atools = unreal.AssetToolsHelpers.get_asset_tools()

def mat(name, base, emissive=None, em_strength=0.0, metallic=0.0, rough=0.5):
    path = "/Game/Forge/" + name
    if unreal.EditorAssetLibrary.does_asset_exist(path):
        unreal.EditorAssetLibrary.delete_asset(path)
    m = atools.create_asset(name, "/Game/Forge", unreal.Material, unreal.MaterialFactoryNew())
    c = mel.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, -400, 0)
    c.set_editor_property("constant", unreal.LinearColor(*base, 1.0))
    mel.connect_material_property(c, "", unreal.MaterialProperty.MP_BASE_COLOR)
    mt = mel.create_material_expression(m, unreal.MaterialExpressionConstant, -400, 150)
    mt.set_editor_property("r", metallic)
    mel.connect_material_property(mt, "", unreal.MaterialProperty.MP_METALLIC)
    rg = mel.create_material_expression(m, unreal.MaterialExpressionConstant, -400, 250)
    rg.set_editor_property("r", rough)
    mel.connect_material_property(rg, "", unreal.MaterialProperty.MP_ROUGHNESS)
    if emissive:
        e = mel.create_material_expression(m, unreal.MaterialExpressionConstant3Vector, -400, 350)
        e.set_editor_property("constant", unreal.LinearColor(*[v * em_strength for v in emissive], 1.0))
        mel.connect_material_property(e, "", unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    mel.recompile_material(m)
    return m

def mesh(path, loc, scale, material, rot=(0, 0, 0)):
    sm = unreal.EditorAssetLibrary.load_asset(path)
    a = actor_sub.spawn_actor_from_object(sm, unreal.Vector(*loc), unreal.Rotator(*rot))
    a.set_actor_scale3d(unreal.Vector(*scale))
    a.static_mesh_component.set_material(0, material)
    return a

def build():
    log("building level")
    level_sub.new_level("/Game/Forge/ForgeMap_%d" % int(time.time()))
    floor = mat("M_Floor", (0.035, 0.03, 0.04), metallic=0.6, rough=0.28)
    brass = mat("M_Brass", (0.85, 0.55, 0.18), metallic=1.0, rough=0.22)
    steel = mat("M_Steel", (0.22, 0.24, 0.28), metallic=1.0, rough=0.35)
    cyan = mat("M_Cyan", (0.1, 0.7, 1.0), emissive=(0.2, 0.75, 1.0), em_strength=6.0, rough=0.1)
    mag = mat("M_Magenta", (0.9, 0.2, 0.8), emissive=(1.0, 0.25, 0.85), em_strength=5.0, rough=0.1)
    amber = mat("M_Amber", (1.0, 0.6, 0.1), emissive=(1.0, 0.55, 0.12), em_strength=9.0, rough=0.2)

    B = "/Engine/BasicShapes/"
    mesh(B + "Plane", (0, 0, 0), (60, 60, 1), floor)
    mesh(B + "Cube", (0, 2400, 900), (60, 1, 20), steel)                 # back wall
    # central dais: stacked cylinders
    mesh(B + "Cylinder", (0, 0, 25), (9, 9, 0.5), steel)
    mesh(B + "Cylinder", (0, 0, 60), (7, 7, 0.4), brass)
    mesh(B + "Cylinder", (0, 0, 90), (5.2, 5.2, 0.25), cyan)
    # hovering core
    mesh(B + "Sphere", (0, 0, 330), (1.6, 1.6, 1.6), amber)
    # halo rings made of small cubes
    for ring, (r, z, m, n) in enumerate([(420, 330, cyan, 36), (560, 260, brass, 48)]):
        for i in range(n):
            a = 2 * math.pi * i / n
            mesh(B + "Cube", (r * math.cos(a), r * math.sin(a), z + 40 * math.sin(a * 2 + ring)),
                 (0.22, 0.6, 0.12), m, rot=(0, math.degrees(a), 0))
    # six crystal nodes on pillars
    for i in range(6):
        a = 2 * math.pi * i / 6 + 0.3
        x, y = 1050 * math.cos(a), 1050 * math.sin(a) + 300
        mesh(B + "Cylinder", (x, y, 110), (1.4, 1.4, 2.2), steel)
        mesh(B + "Cone", (x, y, 360), (0.9, 0.9, 1.6), cyan if i % 2 == 0 else mag)
        mesh(B + "Cone", (x, y, 250), (0.9, 0.9, 0.8), brass, rot=(180, 0, 0))
    # back arches / panels
    for i in range(-3, 4):
        mesh(B + "Cube", (i * 700, 2300, 500), (0.6, 0.6, 10), brass)
        mesh(B + "Cube", (i * 700 + 350, 2350, 700), (2.6, 0.2, 0.15), cyan if i % 2 else mag)

    # lights
    sun = actor_sub.spawn_actor_from_class(unreal.DirectionalLight, unreal.Vector(0, 0, 2000), unreal.Rotator(0, -35, 120))
    sun.light_component.set_intensity(1.2)
    sun.light_component.set_light_color(unreal.LinearColor(0.55, 0.62, 1.0, 1))
    sky = actor_sub.spawn_actor_from_class(unreal.SkyLight, unreal.Vector(0, 0, 1500))
    sky.light_component.set_intensity(0.6)
    sky.light_component.set_editor_property("real_time_capture", True)
    pass  # no atmosphere: dark interior forge
    core = actor_sub.spawn_actor_from_class(unreal.PointLight, unreal.Vector(0, 0, 330))
    core.point_light_component.set_intensity(900)
    core.point_light_component.set_light_color(unreal.LinearColor(1.0, 0.6, 0.2, 1))
    core.point_light_component.set_attenuation_radius(3000)
    for i, col in enumerate([(0.2, 0.7, 1.0), (1.0, 0.25, 0.85), (0.2, 0.7, 1.0)]):
        p = actor_sub.spawn_actor_from_class(unreal.PointLight, unreal.Vector((i - 1) * 1300, 900, 600))
        p.point_light_component.set_intensity(700)
        p.point_light_component.set_light_color(unreal.LinearColor(*col, 1))
        p.point_light_component.set_attenuation_radius(2600)
    fog = actor_sub.spawn_actor_from_class(unreal.ExponentialHeightFog, unreal.Vector(0, 0, 0))
    fc = fog.component
    fc.set_editor_property("fog_density", 0.008)
    fc.set_editor_property("enable_volumetric_fog", True)
    fc.set_editor_property("fog_inscattering_luminance", unreal.LinearColor(0.04, 0.05, 0.12, 1))

    ppv = actor_sub.spawn_actor_from_class(unreal.PostProcessVolume, unreal.Vector(0, 0, 0))
    ppv.set_editor_property("unbound", True)
    s = ppv.settings
    for k, v in [("override_bloom_intensity", True), ("bloom_intensity", 0.9),
                 ("override_auto_exposure_method", True), ("auto_exposure_method", unreal.AutoExposureMethod.AEM_MANUAL),
                 ("override_auto_exposure_bias", True), ("auto_exposure_bias", 1.3), ("override_auto_exposure_apply_physical_camera_exposure", True), ("auto_exposure_apply_physical_camera_exposure", False),
                 ("override_vignette_intensity", True), ("vignette_intensity", 0.55),
                 ("override_dynamic_global_illumination_method", True),
                 ("dynamic_global_illumination_method", unreal.DynamicGlobalIlluminationMethod.LUMEN),
                 ("override_reflection_method", True), ("reflection_method", unreal.ReflectionMethod.LUMEN)]:
        try:
            s.set_editor_property(k, v)
        except Exception as e:
            log("pp skip %s: %s" % (k, e))
    ppv.set_editor_property("settings", s)

    cam_loc = unreal.Vector(0, -2300, 1100)
    cam_rot = unreal.Rotator(0, -22, 90)
    cam = actor_sub.spawn_actor_from_class(unreal.CineCameraActor, cam_loc, cam_rot)
    cc = cam.get_cine_camera_component()
    cc.set_editor_property("current_focal_length", 24.0)

    rt = unreal.RenderingLibrary.create_render_target2d(unreal.EditorLevelLibrary.get_editor_world(), W, H,
                                                         unreal.TextureRenderTargetFormat.RTF_RGBA16F)
    capa = actor_sub.spawn_actor_from_class(unreal.SceneCapture2D, cam_loc, cam_rot)
    sc = capa.capture_component2d
    sc.set_editor_property("texture_target", rt)
    sc.set_editor_property("capture_source", unreal.SceneCaptureSource.SCS_FINAL_TONE_CURVE_HDR)
    sc.set_editor_property("fov_angle", 73.0)
    sc.set_editor_property("capture_every_frame", True)
    sc.set_editor_property("post_process_settings", s)
    sc.set_editor_property("post_process_blend_weight", 1.0)
    pass
    log("level built")
    return cam, sc, rt

state = {"tick": 0, "done": False}
try:
    CAM, SC, RT = build()
except Exception:
    log("BUILD FAIL\n" + traceback.format_exc())
    unreal.SystemLibrary.quit_editor()
    raise

def on_tick(dt):
    if state["done"]:
        return
    state["tick"] += 1
    t = state["tick"]
    try:
        if t % 60 == 0:
            n = unreal.ShaderCompilingLibrary.get_num_remaining_jobs() if hasattr(unreal, "ShaderCompilingLibrary") else -1
            log("tick %d, shader jobs remaining=%s" % (t, n))
        for k, tt in enumerate((600, 1500)):
            if t == tt:
                SC.capture_scene()
            if t == tt + 30:
                unreal.RenderingLibrary.export_render_target(unreal.EditorLevelLibrary.get_editor_world(), RT, OUT, "ue5_forge_capture_%d.hdr" % k)
                unreal.AutomationLibrary.take_high_res_screenshot(W, H, os.path.join(OUT, "ue5_forge_env_%d.png" % k), CAM)
                log("capture pass %d exported (elapsed %.0fs)" % (k, time.time() - T0))
        if t >= 1600:
            state["done"] = True
            log("quitting")
            unreal.SystemLibrary.quit_editor()
    except Exception:
        log("TICK FAIL\n" + traceback.format_exc())
        state["done"] = True
        unreal.SystemLibrary.quit_editor()

unreal.register_slate_post_tick_callback(on_tick)
log("tick callback registered")
