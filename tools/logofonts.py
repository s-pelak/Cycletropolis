# cuts each open font down to the few letters a logo needs. python3 tools/logofonts.py <folder with @fontsource packages>
import sys,os,subprocess
from pathlib import Path
from fontTools.ttLib import TTFont
F={'exl':('orbitron',700,'EX LABS'),'whinespace':('michroma',400,'WHINESPACE'),'capitalized':('archivo-black',400,'CAPITALIZED'),'sir':('outfit',600,'sirvélo'),'lore':('sora',700,'loredale'),'ditch':('unbounded',800,'DITCH'),'scoot':('archivo-black',400,'SCOOT'),'med':('krona-one',400,'MEDIUM'),'loaf':('nunito',900,'loäf'),'guack':('chango',400,'Guac'),'old':('anton',400,'OT'),'gg':('black-ops-one',400,'GORILLA GRAVY'),'divot':('exo-2',900,'divot'),'good':('kaushan-script',400,'Goody'),'allow':('jost',600,'ALLOWED'),'big':('alfa-slab-one',400,'BIGFOOT'),'resv':('josefin-sans',700,'RESERVATION'),'rink':('saira-stencil-one',400,'RED INK'),'champ':('pacifico',400,'Champagnolo'),'havoc':('archivo-black',400,'HAVOC'),'gath':('staatliches',400,'GATHER'),'heavy':('dela-gothic-one',400,'HEAVYWEIGHT'),'jel':('righteous',400,'Jelée'),'zip':('racing-sans-one',400,'ZIPPY'),'ched':('titillium-web',900,'DT CHED'),'wolv':('russo-one',400,'WOLV'),'socks':('titan-one',400,'ROCKSOCKS'),'ind':('chakra-petch',700,'industry 4.5'),'nerd':('varela-round',400,'nerd'),'scram':('titillium-web',900,'SCRAM'),'pw':('oxanium',800,'C-WORKS'),'col':('cinzel',900,'COLDNACHO'),'bia':('lobster',400,'Bianchovy'),'bat':('abril-fatface',400,'BATTAGLEAM'),'rib':('uncial-antiqua',400,'Ribbitwell'),'slow':('bungee',400,'SLOWVAGEN'),'argo':('syne',800,'ARGONOPE'),'neon':('tilt-neon',400,'Radon 86'),'zz':('dela-gothic-one',400,'4Zz'),'puff':('chewy',400,'Puffy'),'winn':('shrikhand',400,'Schwinnebago'),'snz':('goldman',700,'SANTA SNUZ'),'grov':('playfair-display',600,'grovel'),'noobhurt':('russo-one',400,'NOOBHURT'),'alleged':('days-one',400,'ALLEGED'),'willy':('philosopher',700,'Willy'),'frac':('michroma',400,'FRACTION'),'sph':('audiowide',400,'SPHERE'),'pin':('saira',900,'PINOCCHIO'),'oy':('paytone-one',400,'ORBAE'),'fallout':('saira-stencil-one',400,'FALLOUT'),'jone':('limelight',400,'Joneses'),'stain':('rubik-wet-paint',400,'STAIN'),'closed':('staatliches',400,'CLOSED'),'bs':('permanent-marker',400,'BS BIKES'),'prov':('staatliches',400,'PROVINCE'),'decaf':('lilita-one',400,'decaf'),'crump':('fredoka',600,'CRUMPTON'),'blamed':('russo-one',400,'BLAMED'),'karen':('yeseva-one',400,'CRISP KING'),'shim':('exo-2',800,'SHIMMYNO'),'garb':('comfortaa',700,'garbage-ruk'),'kfc':('rammetto-one',400,'KFC'),'cspd':('orbitron',700,'CERAMIC SPEEDING'),'nope':('graduate',400,'NOPE'),'phil':('rye',400,'PHIL WOULD'),'torq':('fugaz-one',400,'TORQUE OF THE TOWN'),'incon':('titillium-web',900,'Incontinental'),'vic':('playfair-display',900,'Victoria'),'shwal':('saira',800,'SHWALLOW'),'maxx':('anton',400,'MAXXED'),'kinda':('bowlby-one',400,'KINDA'),'wth':('syncopate',700,'WTH'),'pierogi':('oswald',700,'PIEROGI'),'misch':('kanit',800,'MISCHIEF-LIN')}
def rename_subset(path):
    # Modified subsets use their own family names, including fonts with OFL
    # Reserved Font Names. Keep the upstream copyright and license records.
    with TTFont(path, recalcTimestamp=False, recalcBBoxes=False) as font:
        family = f"Grand Cyclismo Logo {path.stem}"
        names = font['name']
        names.setName(family, 1, 3, 1, 0x409)
        names.setName(family, 3, 3, 1, 0x409)
        names.setName(family, 4, 3, 1, 0x409)
        names.setName(family.replace(' ', '-'), 6, 3, 1, 0x409)
        identities = {1, 3, 4, 6, 16, 18, 20, 21, 25}
        names.names = [
            entry for entry in names.names
            if entry.nameID not in identities
            or (entry.nameID in {1, 3, 4, 6}
                and (entry.platformID, entry.platEncID, entry.langID) == (3, 1, 0x409))
        ]
        font.save(path)

if sys.argv[1:] == ['--rename-existing']:
    for path in sorted(Path('assets/fonts').glob('*.woff2')):
        rename_subset(path)
    sys.exit()

ONLY=sys.argv[2:]
os.makedirs('assets/fonts',exist_ok=True)
for k,(n,w,t) in F.items():
    if ONLY and k not in ONLY:continue
    path = Path('assets/fonts') / f'{k}.woff2'
    subprocess.run([sys.executable,'-m','fontTools.subset',f'{sys.argv[1]}/{n}/files/{n}-latin-{w}-normal.woff2','--text='+t,'--flavor=woff2','--layout-features=kern',f'--output-file={path}'],check=True)
    rename_subset(path)
