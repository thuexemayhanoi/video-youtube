import importlib.util,os,pathlib,tempfile,unittest
from unittest.mock import patch
import numpy as np,soundfile as sf
p=pathlib.Path(__file__).resolve().parents[1]/'tools/audio.py'
s=importlib.util.spec_from_file_location('cine_audio',p);A=importlib.util.module_from_spec(s);s.loader.exec_module(A)
class Foley(unittest.TestCase):
 def test_missing(self):
  with patch.dict(os.environ,{'EARSHOT':''}):
   with self.assertRaises(RuntimeError):A.earshot_cue('es:wood footstep',1,'unused',0)
 def test_cache(self):
  with tempfile.TemporaryDirectory() as d:
   exe=pathlib.Path(d)/'earshot';exe.touch();exe.chmod(0o755)
   def fake(args,**kw):
    self.assertNotIn('GEMINI_API_KEY',kw['env'])
    sf.write(args[args.index('-o')+1],np.sin(np.arange(4800)*.1)*.1,48000)
   with patch.dict(os.environ,{'EARSHOT':str(exe),'GEMINI_API_KEY':'dummy'}),patch.object(A.subprocess,'run',side_effect=fake) as r:
    np.testing.assert_equal(A.earshot_cue('es:wood footstep',.1,d,0),A.earshot_cue('es:wood footstep',.1,d,0))
    self.assertEqual(r.call_count,1)
    A.earshot_cue('es:wood footstep',.2,d,0);self.assertEqual(r.call_count,2)
    with self.assertRaises(ValueError):A.earshot_cue('es:--help',1,d,0)
if __name__=='__main__':unittest.main()
