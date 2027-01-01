/** The geometric data is entirely sourced from Oreo Doodle Icons (MIT).
 * Motifs are curated arrangements of unmodified source paths, not bespoke SVG art. */
import {doodlePaths,type DoodleId} from './vendor/oreo/paths.ts';
export type Part={icon:DoodleId;x:number;y:number;size:number;rotation?:number};
export type Motif={label:string;parts:Part[];motion:'float'|'perch'|'grow'|'drift'};
const part=(icon:DoodleId,x=0,y=0,size=1,rotation=0):Part=>({icon,x,y,size,rotation});
const single=(label:string,icon:DoodleId,motion:Motif['motion']='float'):Motif=>({label,parts:[part(icon)],motion});
const pair=(label:string,a:Part,b:Part,motion:Motif['motion']='float'):Motif=>({label,parts:[a,b],motion});
export {doodlePaths};
export const motifs={
 flyingFish:single('Poisson dans le ciel','fish','float'),
 cloudMoon:single('Lune dans le nuage','moon-stars','drift'),
 guidingStar:single('Étoile guide','shooting-star','float'),
 starfish:single('Étoile en dérive','star','drift'),
 lantern:single('Lumière vagabonde','bulb','perch'),
 keyBird:pair('Oiseau et clé',part('bird',-.13,-.13,.78),part('key',.29,.19,.38,-.3),'float'),
 moonDoor:pair('Porte vers la lune',part('home',-.10,.12,.76),part('moon',.30,-.27,.36),'grow'),
 palmHouse:single('Maison minuscule','home','perch'),
 redThread:single('Fil d’écriture','signature','drift'),
 knotBridge:single('Lien de fil','link','grow'),
 windScript:single('Écriture du vent','falling-leaves','drift'),
 buoy:single('Anneau sous le bateau','ring','perch'),
 sailWings:single('Papillon sur les voiles','butterfly','perch'),
 starTraveler:pair('Voyageur étoilé',part('user',-.12,.10,.76),part('star',.26,-.24,.39),'perch'),
 paperFlight:single('Envol de papier','send','float'),
 irisConstellation:single('Constellation intérieure','moon-stars','drift'),
 tearFish:single('Poisson dans le regard','fish','float'),
 eyeFlower:single('Fleur qui regarde','daisy','grow'),
 flowerWings:pair('Papillon et fleur',part('butterfly',-.14,-.12,.76),part('flower',.27,.24,.46),'float'),
 rootLeaves:single('Feuilles des racines','leaf','grow'),
 stoneTree:single('Arbre de poche','tree-pine','grow'),
 handBird:single('Oiseau offert','bird','perch'),
 doorKey:single('Petite clé','key','perch'),
 featherFish:single('Poisson plume','fish','drift'),
 crowFlower:pair('Oiseau-fleur',part('bird',-.08,.12,.83),part('daisy',.22,-.28,.35),'perch'),
 reverseTree:single('Arbre à contretemps','tree-pine','grow'),
 rainUmbrella:single('Parapluie dans le nuage','umbrella','drift'),
 pearlHeart:single('Cœur suspendu','heart','float'),
 risingSun:single('Soleil levant','sun','grow'),
 driftingBalloon:single('Ballons en dérive','balloons','float'),
 openBook:single('Livre ouvert','book-open','perch'),
} satisfies Record<string,Motif>;
export type MotifId=keyof typeof motifs;
