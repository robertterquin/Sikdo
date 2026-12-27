import type { CombatName } from '../expansion/combatants'
import { fighters, type FighterName } from './moves'

export type FaceoffExchange = [playerLine: string, opponentLine: string]

const rivalPairs: Record<string, FaceoffExchange> = {
  'Pio:Maya': ['Kaya mo bang sabayan ang sipa ko?', 'Sa entablado, ako ang nagbibigay ng kumpas.'],
  'Maya:Badong': ['Dahan-dahan, mangkok ang hawak mo!', 'Takip ito, Maya. Mas matibay pa sa sahig mo.'],
  'Badong:Nena': ['Huwag mong babasain ang luwad ko!', 'Balita ko matibay na raw. Subukan natin.'],
  'Nena:Isko': ['Ang dami na namang uling sa uniporme mo!', 'Kapag natalo ako, ako na ang maglalaba.'],
  'Isko:Pio': ['Huling biyahe na, iho. Habol ka pa?', 'Mauna ka na. Aabutan kita!'],
  'Lira:Dangal': [
    'May liham pa akong ihahatid bago dumilim, Mang Dangal.',
    'Walang dadaan sa pantalan hangga’t hawak ko ang baston.',
  ],
  'Dangal:Lira': [
    'Mabilis ka nga, Lira, pero bakal ang harang ng daungan.',
    'Subukan mo akong habulin sa gitna ng hangin.',
  ],
  'Belen:Simo': [
    'Matigas ang balikat mo, Simo—tingnan natin kung mas matigas sa palihan.',
    'Hindi natatakot ang kargador sa init ng baga.',
  ],
  'Simo:Belen': [
    'Baka mabasag ang martilyo mo sa bigat ng buhat ko.',
    'Walang bakal na sumusuko sa apoy, Simo.',
  ],
  'Sela:Kiko': [
    'Ako ang gumawa ng bangka mo, Kiko—alam ko bawat liko niyan.',
    'Pero ako ang sumasagwan sa alon araw-araw, Sela.',
  ],
  'Kiko:Sela': [
    'Huwag kang kumurap—malakas ang hila ng lambat ngayon.',
    'Basta may kahoy sa kamay ko, makakatawid ako.',
  ],
  'Ines:Mina': [
    'Pakinggan mo ang tambol—hindi mo masasabayan ang kumpas ko.',
    'Isang maling pulso lang, mahuhuli na kita sa habi.',
  ],
  'Mina:Ines': [
    'Malakas ang tunog ng parada, pero mas matalas ang tahimik na kamay.',
    'Tingnan natin kung sino ang mawawala sa ritmo.',
  ],
  'Aris:Lira': [
    'Curfew na sa bayan, Lira. Itabi mo muna ang liham.',
    'Hindi marunong maghintay ang balita, Sereno.',
  ],
  'Lira:Aris': [
    'Bawat eskinita kabisado ko na, Aris.',
    'Kaya nga dala ko ang parol—walang maitatago sa ilaw.',
  ],
  'Tala:Dangal': [
    'Sa kabundukan, mas mabilis ang paa kaysa sa kahoy na harang.',
    'Dito sa patag, bigat at tindig ang nagwawagi.',
  ],
  'Aris:Sela': [
    'May nag-ulat ng gulo sa may pampang, Sela.',
    'Kung gusto mo ng katahimikan, subukan mo akong pigilan.',
  ],
  'Mina:Belen': [
    'Mabigat ang hampas ng panday—kaya madaling basahin.',
    'Isang tama lang ng palihan, sira ang depensa mo.',
  ],
  'Tala:Ines': [
    'Ang hangin sa hagdan ng palayan ang sarili kong musika.',
    'Sasabayan ko ang lipad mo ng palo ng tambol.',
  ],
  'Tomas:Kiko': [
    'Malakas ang agos mo, Kiko, pero dito sa asinan ang araw ang nagpapatuyo ng dagat.',
    'Tingnan natin kung kaya ng kalaykay mo ang bigat ng sagwan.',
  ],
  'Kiko:Tomas': [
    'Sanay ako sa tubig-alat, Mang Tomas—hindi ako madudulas sa pilapil mo.',
    'Huwag kang magmadali; bawat hakbang dito ay binabasa ng asin.',
  ],
  'Tomas:Dangal': [
    'Matagal ka nang nakabantay sa daungan, Dangal—pahinga ka muna sa ilalim ng araw.',
    'Hindi matitinag ng kalaykay ang haligi ng pantalan.',
  ],
  'Dalisay:Tala': [
    'Mabilis ka sa hagdan ng palayan, Tala—tingnan natin kung kaya mo ang tulay ng bangin.',
    'Kahit sa lubid o ulap, hindi ako mauunahan ng kahit sino.',
  ],
  'Tala:Dalisay': [
    'Laging mahigpit ang tali mo, Dalisay—subukan mong habulin ang hangin ng bundok.',
    'Isang pitik lang ng lubid, bababa ka rin sa lupa.',
  ],
  'Dalisay:Lira': [
    'Dadaan ka sa tulay ko, Lira? Bayaran mo muna ng isang laban.',
    'Walang tulay na makakapigil sa liham ko—tara!',
  ],
  'Nardo:Ines': [
    'Malakas ang tambol mo sa plasa, Ines—pero batingaw ko ang maririnig sa gitna ng unos.',
    'Pakinggan natin kung alin ang mas matagal na umalingawngaw, Mang Nardo!',
  ],
  'Ines:Nardo': [
    'Ilang bagyo na ang sinabayan ng kampana mo, Mang Nardo?',
    'Mas marami pa sa bilang ng mga pista sa bayan.',
  ],
  'Nardo:Dangal': [
    'Ikaw ang bantay ng pantalan, ako ang ilaw ng bangin—magandang sukatan ito.',
    'Patunayan natin kung kaninong tindig ang mas matibay sa alon.',
  ],
  'Pilar:Mina': [
    'Nakikita mo ang bawat hibla, Mina—pero kaya mo bang basahin ang usok ng kamangyan?',
    'Hawiin ko lang ang usok mo sa isang kisapmata, Pilar.',
  ],
  'Pilar:Nardo': [
    'Malakas ang alingawngaw ng batingaw mo, Mang Nardo—pero mas mabilis ang hakbang sa lilim ng balete.',
    'Walang anino na makakatakas sa liwanag ng parola.',
  ],
  'Pilar:Ines': [
    'May dalang tambol ka sa looban, Ines? Huwag mong guluhin ang mga ibon sa balete.',
    'Mas gising ang looban kapag may tugtog—tara sa gitna!',
  ],
  'Ramon:Lira': [
    'Isang yantok lang ang dala mo, Lira—subukan mong sabayan ang dalawang bahi.',
    'Sapat na ang isa kapag mas mabilis ang kamay ko, Ramon!',
  ],
  'Lira:Ramon': [
    'Puro sinawali ka na naman, Ramon—may bago ka bang hakbang ngayon?',
    'Bawat ikot ng bahi may bagong anggulo—panoorin mo nang mabuti.',
  ],
  'Ramon:Simo': [
    'Galing din ako sa tubuhan, Mang Simo—tingnan natin kung mas matigas ang sako mo o ang bahi ko.',
    'Subukan mo, bata—hindi nababasag ng patpat ang balikat ng gilingan.',
  ],
}

const mirrorLines: Record<CombatName, FaceoffExchange> = {
  Pio: ['Hanggang ilan ang kaya mo?', 'Bilangin mo habang hinahabol mo!'],
  Maya: ['Sino sa atin ang bida?', 'Tanungin mo ang mga manonood.'],
  Badong: ['Ako ang humubog sa tapayang iyan!', 'Bakit magkaiba ang tatak sa ilalim?'],
  Nena: ['Ikaw na ang magbanlaw.', 'Pumiga ka muna nang maayos.'],
  Isko: ['Kanino ang sipol na iyan?', 'Sa unang makarating sa dulo.'],
  Lira: ['Parang sarili kong anino ang kaharap ko.', 'Tingnan natin kung sino ang mas mabilis sa hangin.'],
  Dangal: ['Dalawang bantay sa iisang pantalan?', 'Isa lang ang matitira sa dulo ng tulay.'],
  Sela: ['Pamilyar ang kapit mo sa maso.', 'Galing din ako sa parehong gawaan.'],
  Simo: ['Sa wakas—may ka-bigat ako sa laban.', 'Huwag kang uurong sa unang salpok.'],
  Ines: ['Sabay ba tayo sa kumpas?', 'Hindi ako pumapayag na pangalawa sa parada.'],
  Belen: ['Bakal laban sa bakal—maganda ito.', 'Buhayin ang baga ng palihan.'],
  Kiko: ['Pareho tayong sanay sa agos ng ilog.', 'Tingnan natin kung kaninong sagwan ang mas matibay.'],
  Mina: ['Nabasa mo agad ang tindig ko.', 'Kaya hindi kita bibigyan ng pagkakataon.'],
  Aris: ['Dalawang ronda sa iisang gabi.', 'Isa lang ang may hawak ng ilaw dito.'],
  Tala: ['Kaya mo bang sabayan ang talon ng bundok?', 'Ipakita mo kung hanggang saan ang lakas mo.'],
  Tomas: ['Dalawang salakot sa iisang asinan?', 'Isa lang ang mag-uuwi ng ani bago gumabi.'],
  Dalisay: ['Dalawang tali sa iisang tulay?', 'Isa lang ang makakatawid sa bangin nang buo.'],
  Nardo: ['Dalawang batingaw bago ang sigwa?', 'Isa lang ang magbabantay sa parola ngayong gabi.'],
  Pilar: ['Dalawang albularyo sa iisang looban?', 'Tingnan natin kung kaninong kamangyan ang mas matapang.'],
  Ramon: ['Apat na bahi sa iisang tubuhan?', 'Mabilis ang makakaligtas sa sinawali na ito.'],
}

export const victoryQuotes: Record<CombatName, string> = {
  Pio: 'Isa pa? Mahaba pa ang oras bago tumunog ang kampana.',
  Maya: 'Salamat sa pagsabay. Sabay na rin tayong yumukod.',
  Badong: 'Buô pa ang takip. Ikaw, kumusta ang tuhod mo?',
  Nena: 'Magpahinga ka muna sa lilim. Ako na ang magbabanlaw.',
  Isko: 'Sakay na, kaibigan. May upuan pa sa tabi ng bintana.',
  Lira: 'Naihatid na ang mensahe. Walang makakapigil sa hangin.',
  Dangal: 'Tahimik na ulit ang pantalan. Bumalik ka kapag matatag na ang tindig mo.',
  Sela: 'Maayos ang agos, matibay ang bangka—tapos na ang trabaho.',
  Simo: 'Hindi nadadaan sa bilis ang bigat ng karanasan.',
  Ines: 'Hanggang sa huling palo, akin pa rin ang kumpas ng bayan.',
  Belen: 'Sa apoy at hampas ng bakal nalalaman kung sino ang tunay na matibay.',
  Kiko: 'Kapag natuto kang sumabay sa alon, kahit malakas na agos ay kakampi mo.',
  Mina: 'Bawat galaw mo ay nakita ko na bago pa tumama.',
  Aris: 'Ligtas na ang gabi. Balik na sa ronda.',
  Tala: 'Mula sa itaas ng hagdan ng palayan, kita ko na ang dulo ng laban.',
  Tomas: 'Malinaw ang salamin ng asinan—kapag marunong kang maghintay, kusa itong bumubuo ng lakas.',
  Dalisay: 'Matibay ang buhol, malinaw ang tawid—walang nakakalusot sa tulay ng bangin.',
  Nardo: 'Nakatayo pa rin ang parola. Kahit malakas ang alon, hindi mamamatay ang ilaw.',
  Pilar: 'Kumalma na ang usok sa ilalim ng balete—may gamot pa ako kung kailangan mo ng pahinga.',
  Ramon: 'Malinis ang sinawali, eksakto ang salubong—walang puwang sa dalawang bahi.',
}

/** Returns authentic rival pre-fight banter for any matchup, including iconic pairs and mirrors. */
export function getFaceoffBanter(player: FighterName, opponent: FighterName): FaceoffExchange {
  if (player === opponent) return mirrorLines[player]
  const pair = rivalPairs[`${player}:${opponent}`]
  if (pair) return pair
  return [fighters[player].quote, fighters[opponent].quote]
}

/** Returns the winning fighter's signature post-match Filipino komiks quote. */
export function getVictoryQuote(winner: FighterName): string {
  return victoryQuotes[winner]
}

/** Formats round-start callouts: crisp English round numbers with iconic HULING LABAN on match point. */
export function formatRoundCallout(roundNumber: number, decisive: boolean): { title: string; subtitle: string } {
  const title = decisive ? 'HULING LABAN' : `ROUND ${roundNumber}`
  return {
    title,
    subtitle: decisive ? 'Final round — give everything!' : 'Ready… read the strike.',
  }
}
