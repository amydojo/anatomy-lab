"""DENTITION 001 asset preflight. Blender 4.2+, local, offline.
Run: blender -b -t 4 --python-exit-code 1 --python scripts/prepare_dentition_001.py -- INPUT OUTPUT --crown-axis +Z --mm-per-unit 1
Axis and units must be verified against the actual imported specimen before supplying.
No generated asset or manifest is evidence of mechanical qualification.
"""
import argparse, hashlib, json, math, pathlib, shutil, sys
import bpy, bmesh
from mathutils import Vector

SOURCE = "https://sketchfab.com/3d-models/left-maxillary-first-permanent-molar-fdi-26-f4bfb39e47bd45448a8a26a4a9a8bbb1"
AXES = {s+a: Vector(tuple((1 if s=="+" else -1) if i==k else 0 for i in range(3))) for s in ("+","-") for k,a in enumerate("XYZ")}
def digest(p):
    h=hashlib.sha256()
    with p.open("rb") as f:
        for chunk in iter(lambda:f.read(1<<20), b""): h.update(chunk)
    return h.hexdigest()
def audit(obj):
    bm=bmesh.new()
    bm.from_mesh(obj.data)
    result={"vertices":len(bm.verts),"triangles":len(bm.faces),
            "boundary_edges":sum(e.is_boundary for e in bm.edges),
            "nonmanifold_edges":sum(not e.is_manifold for e in bm.edges),
            "degenerate_faces":sum(f.calc_area()<=1e-18 for f in bm.faces),
            "winding_discontinuities":sum(e.is_manifold and not e.is_contiguous for e in bm.edges)}
    seen=set(); sizes=[]
    for v in bm.verts:
        if v in seen: continue
        seen.add(v); stack=[v]; n=0
        while stack:
            q=stack.pop(); n+=1
            for e in q.link_edges:
                w=e.other_vert(q)
                if w not in seen: seen.add(w); stack.append(w)
        sizes.append(n)
    result["components"]=len(sizes)
    result["largest_component_vertices"]=max(sizes,default=0)
    bm.free()
    result["bounds_m"]=[[min(v.co[i] for v in obj.data.vertices) for i in range(3)],
                        [max(v.co[i] for v in obj.data.vertices) for i in range(3)]]
    return result
def triangulate(obj):
    bm=bmesh.new(); bm.from_mesh(obj.data)
    bmesh.ops.triangulate(bm,faces=list(bm.faces))
    bm.to_mesh(obj.data); bm.free(); obj.data.update()
def save_glb(obj,path):
    bpy.ops.object.select_all(action="DESELECT"); obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.export_scene.gltf(filepath=str(path),export_format="GLB",use_selection=True,export_yup=True)
    return {"file":path.name,"bytes":path.stat().st_size,"sha256":digest(path)}
def main():
    ap=argparse.ArgumentParser()
    ap.add_argument("source",type=pathlib.Path); ap.add_argument("out",type=pathlib.Path)
    ap.add_argument("--crown-axis",required=True,choices=list(AXES))
    ap.add_argument("--mm-per-unit",required=True,type=float)
    a=ap.parse_args(sys.argv[sys.argv.index("--")+1:])
    if not math.isfinite(a.mm_per_unit) or a.mm_per_unit<=0: ap.error("positive verified units required")
    p=a.source.resolve(); out=a.out.resolve()
    if not p.is_file(): ap.error("original source file required")
    if p.suffix.lower() not in (".glb",".gltf",".obj",".stl"): ap.error("extract original GLB, glTF, OBJ or STL first")
    if out.exists(): ap.error("output must be a new directory; never overwrite the master")
    bpy.ops.wm.read_factory_settings(use_empty=True)
    ext=p.suffix.lower()
    if ext in (".glb",".gltf"): bpy.ops.import_scene.gltf(filepath=str(p))
    elif ext==".obj": bpy.ops.wm.obj_import(filepath=str(p))
    else: bpy.ops.wm.stl_import(filepath=str(p))
    meshes=[o for o in bpy.context.scene.objects if o.type=="MESH"]
    if len(meshes)!=1: raise RuntimeError("Expected one exterior mesh; inspect multi-mesh source manually")
    obj=meshes[0]
    if not len(obj.data.vertices) or not len(obj.data.polygons): raise RuntimeError("Empty source")
    bpy.ops.object.select_all(action="DESELECT"); obj.select_set(True); bpy.context.view_layer.objects.active=obj
    # Keep the source immutable. Bake import transform, align approved crown axis with Blender +Z (glTF +Y).
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    for v in obj.data.vertices:
        if not all(math.isfinite(x) for x in v.co): raise RuntimeError("Nonfinite source coordinate")
    rot=AXES[a.crown_axis].rotation_difference(Vector((0,0,1)))
    scale=a.mm_per_unit/1000
    for v in obj.data.vertices: v.co=rot@v.co*scale
    center=Vector([(min(v.co[i] for v in obj.data.vertices)+max(v.co[i] for v in obj.data.vertices))/2 for i in range(3)])
    for v in obj.data.vertices: v.co-=center
    triangulate(obj)
    out.mkdir(parents=True)
    # Preserve the exact source bytes separately from any derived mesh. For external glTF/OBJ
    # dependencies, also retain the original downloaded archive separately.
    master=out/("source-original"+ext); shutil.copy2(p,master)
    base=audit(obj)
    # No welding, hole filling, smoothing or invented surface; decimation only.
    manifest={"status":"REVIEW_REQUIRED","specimen":"FDI 26","creator":"Melbourne Dental School",
        "source":SOURCE,"license":"Creative Commons Attribution (as listed on source)",
        "source_sha256":digest(master),"source_file":master.name,"source_geometry":base,
        "orientation":{"verified_input_axis":a.crown_axis,"mm_per_imported_unit":a.mm_per_unit,
            "rotation_xyzw":[rot.x,rot.y,rot.z,rot.w],"center_after_rotation_m":list(center),
            "output":"glTF metres, crown +Y"},
        "derivatives":{},"scale_candidates_footprints_across_crown":{"MACRO":4,"PARK":8,"MONUMENT":16},
        "notes":["Geometry is decimated; inspect cusps and fissures against original.",
          "Measure actual crown width before converting footprint ratios to ATLAS scales.",
          "Collision tier must pass topology, bidirectional surface deviation, swept clearance and native ride tests.",
          "Use collision tier as immutable anchor authority once qualified; do not change rider mechanics."]}
    for name,target in (("hero",200000),("mobile",100000),("collision-candidate",100000)):
        d=obj.copy(); d.data=obj.data.copy(); bpy.context.collection.objects.link(d)
        d.name=name
        bpy.ops.object.select_all(action="DESELECT");d.select_set(True);bpy.context.view_layer.objects.active=d
        if base["triangles"]>target:
            m=d.modifiers.new("Source-preserving candidate decimation","DECIMATE")
            m.ratio=target/base["triangles"]; bpy.ops.object.modifier_apply(modifier=m.name)
        triangulate(d)
        metrics=audit(d)
        manifest["derivatives"][name]={**save_glb(d,out/(name+".glb")),**metrics,
           "topology_review_required":bool(metrics["nonmanifold_edges"] or metrics["degenerate_faces"] or metrics["winding_discontinuities"] or metrics["components"]!=base["components"])}
        bpy.data.objects.remove(d,do_unlink=True)
    (out/"manifest.json").write_text(json.dumps(manifest,indent=2)+"\n")
    print("DENTITION 001 candidates prepared; qualification remains pending.")
if __name__=="__main__": main()
