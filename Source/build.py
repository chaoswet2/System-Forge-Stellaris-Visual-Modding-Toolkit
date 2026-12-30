"""Reproduce the offline release with Python 3.10+ and optionally run the Node 22+ tests."""
from pathlib import Path
import os,subprocess,sys
os.chdir(Path(__file__).resolve().parent)
dest=Path("dist").resolve()
os.environ['FORGE_OUT']=str(dest)
subprocess.run([sys.executable,'f24/build.py'],check=True)
print(dest/'System_Forge_0.25.1.html',flush=True)
if '--test' in sys.argv:
 for case in ['preview-tests.js','deposit-tests.js','storage-test.js','smoke.js','upgrade-tests.js']:
  script=Path('f24/harness.cjs').read_bytes()+b'\n'+Path('f24',case).read_bytes()
  subprocess.run(['node','--input-type=commonjs','-'],input=script,check=True)
