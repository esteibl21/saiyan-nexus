"""Build a standalone Android APK from the local fitness app and verified on-device scanner."""
import argparse
from hashlib import sha256
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import NamedTemporaryFile, TemporaryDirectory
from zipfile import ZipFile

root=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument("output",type=Path)
parser.add_argument("--edition",choices=["personal","shared","shared2","shared3"],required=True)
parser.add_argument("--backup",type=Path)
parser.add_argument("--update-only",action="store_true",help="Build a data-free update for an installed personal edition.")
parser.add_argument("--sdk",type=Path,required=True)
parser.add_argument("--asset-cache",type=Path,required=True)
parser.add_argument("--signing-store",type=Path,required=True)
parser.add_argument("--password-file",type=Path,required=True)
parser.add_argument("--approval-cert",type=Path,required=True,help="DER certificate containing only the invitation authority public key")
args=parser.parse_args()
if args.edition=="personal" and bool(args.backup)==bool(args.update_only):
    parser.error("Choose a backup for a fresh personal install or --update-only for a data-free update.")
if args.edition!="personal" and (args.backup or args.update_only):
    parser.error("The recipient edition always starts clean.")
if args.edition=="personal" and args.output.resolve().is_relative_to(root):
    parser.error("Choose a private output outside the checkout.")
sdk=args.sdk.resolve();bin=sdk/"build-tools/35.0.0";platform=sdk/"platforms/android-35/android.jar"
def run(*args):
    subprocess.run([str(a) for a in args],check=True)
app_id="com.trainingchamber."+args.edition
with TemporaryDirectory(prefix="chamber-apk-") as temp:
    stage=Path(temp);assets=stage/"assets";www=assets/"www"
    run("python3",root/"scripts/build-review.py",www,"--asset-cache",args.asset_cache)
    if args.backup:
        archive=stage/"personal.zip"
        run("python3",root/"scripts/build.py",archive,"--edition","personal","--backup",args.backup)
        with ZipFile(archive) as z:
            for name in ["chamber-profile.js","manifest.json"]:(www/name).write_bytes(z.read(name))
    if args.update_only:
        profile=www/"chamber-profile.js"
        profile.write_text(profile.read_text().replace('chamberEdition = "shared"','chamberEdition = "personal"',1))
        manifest=www/"manifest.json"
        config=json.loads(manifest.read_text())
        config["id"]="./?profile=personal"
        manifest.write_text(json.dumps(config,indent=2))
    model=root/"scanner/food101.onnx";config=json.loads((www/"engine/model.json").read_text())
    with model.open("rb") as src:
        if sha256(src.read()).hexdigest()!=config["sha256"]:parser.error("Install the pinned classifier with scanner/prepare_model.py.")
    shutil.copyfile(model,www/"engine/food101.onnx")
    (www/"engine/model.json").write_text(json.dumps({"bundled":True,"sha256":config["sha256"]}))
    (www/"sw.js").unlink()
    shutil.copyfile(root/"android/native-ui.js",www/"native-ui.js")
    index=www/"index.html";index.write_text(index.read_text().replace('data-scanner="browser"','data-scanner="browser" data-android',1).replace('<script src="chamber-profile.js">','<script src="native-ui.js"></script><script src="chamber-profile.js">',1))
    shutil.copyfile(args.approval_cert,assets/"approval.cer")
    names={"shared":"Codi","shared2":"Kyle","shared3":"Danielle"}
    recipient=names.get(args.edition)
    label="Saiyan Training Chamber"+(" · "+recipient if recipient else "")
    xml=(root/"android/AndroidManifest.xml").read_text().replace("PACKAGE_ID",app_id).replace("EDITION_LABEL",label)
    if recipient:
        xml=xml.replace("<!-- RECIPIENT_INSTALL_PERMISSION -->",'<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES"/>')
        xml=xml.replace("<!-- RECIPIENT_UPDATE_PROVIDER -->",f'<provider android:name="com.trainingchamber.app.UpdateFile" android:authorities="{app_id}.updates" android:exported="false" android:grantUriPermissions="true"/>')
    manifest=stage/"AndroidManifest.xml";manifest.write_text(xml)
    res=stage/"res/mipmap-xxxhdpi";res.mkdir(parents=True)
    shutil.copyfile(root/"icon-192.png",res/"chamber.png")
    run(bin/"aapt2","compile","--dir",res.parent,"-o",stage/"resources.zip")
    base=stage/"base.apk"
    run(bin/"aapt2","link","-I",platform,"--manifest",manifest,"-A",assets,"-o",base,stage/"resources.zip")
    shutil.rmtree(assets)
    classes=stage/"classes";classes.mkdir()
    javac=["javac"] if shutil.which("javac") else ["java","-m","jdk.compiler/com.sun.tools.javac.Main"]
    run(*javac,"-source","8","-target","8","-classpath",platform,"-d",classes,*sorted((root/"android/src").rglob("*.java")))
    dex=stage/"dex";dex.mkdir()
    run("java","-cp",bin/"lib/d8.jar","com.android.tools.r8.D8","--lib",platform,"--min-api","29","--output",dex,*sorted(classes.rglob("*.class")))
    with ZipFile(base,"a") as z:z.write(dex/"classes.dex","classes.dex")
    aligned=stage/"aligned.apk";run(bin/"zipalign","-f","4",base,aligned)
    base.unlink()
    final=stage/"signed.apk"
    run("java","-jar",bin/"lib/apksigner.jar","sign","--ks",args.signing_store,"--ks-pass","file:"+str(args.password_file.resolve()),"--v4-signing-enabled","false","--out",final,aligned)
    run("java","-jar",bin/"lib/apksigner.jar","verify","--verbose",final)
    aligned.unlink()
    with NamedTemporaryFile(dir=args.output.resolve().parent,delete=False) as target:
        pending=Path(target.name)
    try:
        shutil.copyfile(final,pending)
        os.replace(pending,args.output)
    finally:
        pending.unlink(missing_ok=True)
    print(args.output,app_id)
