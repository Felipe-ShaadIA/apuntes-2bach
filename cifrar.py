"""Cifra o descifra los apuntes. La contraseña va en la variable CLAVE, nunca en un archivo.
  CLAVE='...' python3 cifrar.py abrir  carpeta   (crea apuntes.json y los p1.pdf, p2.pdf... en la carpeta)
  CLAVE='...' python3 cifrar.py cerrar carpeta   (crea datos.json y los p1.bin, p2.bin...)
Para cambiar la contraseña: CLAVE la nueva y CAMBIAR=1.
No subas la carpeta: tiene los apuntes sin cifrar. Necesita: pip install cryptography"""
import base64,hashlib,json,os,sys,unicodedata
from pathlib import Path
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
R=Path(__file__).resolve().parent;D=R/"datos.json";N=600000
e=lambda b:base64.b64encode(b).decode();d=base64.b64decode
p="".join(c for c in unicodedata.normalize("NFD",os.environ["CLAVE"]) if not 0x300<=ord(c)<=0x36f)
p=" ".join(p.lower().split());modo,F=sys.argv[1],Path(sys.argv[2])
v=json.loads(D.read_text()) if D.exists() and not os.environ.get("CAMBIAR") else None
sal=d(v["sal"]) if v else os.urandom(16)
A=AESGCM(hashlib.pbkdf2_hmac("sha256",p.encode(),sal,N))
viejo=A.decrypt(d(v["iv"]),d(v["datos"]),None) if v else None # falla si la contraseña no es la de antes
def pdfs(t): return [x["p"] for x in json.loads(t)["docs"].values() if x.get("p")]
if modo=="abrir":
    F.mkdir(exist_ok=True);(F/"apuntes.json").write_bytes(viejo)
    for n in pdfs(viejo):
        b=(R/f"{n}.bin").read_bytes();(F/f"{n}.pdf").write_bytes(A.decrypt(b[:12],b[12:],None))
else:
    t=json.dumps(json.loads((F/"apuntes.json").read_text("utf8")),ensure_ascii=False).encode()
    for n in pdfs(t):
        iv=os.urandom(12);(R/f"{n}.bin").write_bytes(iv+A.encrypt(iv,(F/f"{n}.pdf").read_bytes(),None))
    iv=os.urandom(12);D.write_text(json.dumps(dict(sal=e(sal),vueltas=N,iv=e(iv),datos=e(A.encrypt(iv,t,None)))))
