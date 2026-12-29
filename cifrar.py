"""Cifra o descifra los apuntes. La contraseña va en la variable CLAVE, nunca en un archivo.
  CLAVE='...' python3 cifrar.py abrir  apuntes.json   (datos.json -> apuntes.json)
  CLAVE='...' python3 cifrar.py cerrar apuntes.json   (apuntes.json -> datos.json)
No subas apuntes.json: es el texto sin cifrar. Necesita: pip install cryptography"""
import base64,hashlib,json,os,sys,unicodedata
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
D=Path(__file__).resolve().parent/"datos.json";N=600000
e=lambda b:base64.b64encode(b).decode();d=base64.b64decode
p="".join(c for c in unicodedata.normalize("NFD",os.environ["CLAVE"]) if not 0x300<=ord(c)<=0x36f)
p=" ".join(p.lower().split());modo,f=sys.argv[1],Path(sys.argv[2])
v=json.loads(D.read_text()) if D.exists() else None
clave=lambda sal:hashlib.pbkdf2_hmac("sha256",p.encode(),sal,N)
if modo=="abrir":
    f.write_bytes(AESGCM(clave(d(v["sal"]))).decrypt(d(v["iv"]),d(v["datos"]),None))
else:
    sal=d(v["sal"]) if v else os.urandom(16);iv=os.urandom(12)
    if v: AESGCM(clave(sal)).decrypt(d(v["iv"]),d(v["datos"]),None) # falla si la contraseña no es la de antes
    t=json.dumps(json.loads(f.read_text("utf8")),ensure_ascii=False).encode()
    D.write_text(json.dumps(dict(sal=e(sal),vueltas=N,iv=e(iv),datos=e(AESGCM(clave(sal)).encrypt(iv,t,None)))))
