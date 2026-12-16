/*
 * Common English words for course drills, roughly most common first.
 * A lesson only uses the words made entirely of keys learned so far.
 * Works as a browser global (window.WORDS) and as a Node module.
 */
(function (root) {
  'use strict';
  const RAW = `
the of and to in is you that it he was for on are as with his they at be this have from or one had by
word but not what all were we when your can said there use an each which she do how their if will up other
about out many then them these so some her would make like him into time has look two more write go see
number no way could people my than first water been call who oil its now find long down day did get come
made may part over new sound take only little work know place year live me back give most very after thing
our just name good sentence man think say great where help through much before line right too mean old any
same tell boy follow came want show also around form three small set put end does another well large must
big even such because turn here why ask went men read need land different home us move try kind hand picture
again change off play spell air away animal house point page letter mother answer found study still learn
should world high every near add food between own below country plant last school father keep tree never
start city earth eye light thought head under story saw left few while along might close something seem next
hard open example begin life always those both paper together got group often run important until children
side feet car mile night walk white sea began grow took river four carry state once book hear stop without
second later miss idea enough eat face watch far really almost let above girl sometimes mountain cut young
talk soon list song being leave family it's

a i as ask all add dad sad lad fall falls salad salads flask alas lass glass gal gas has had half hall
halls shall glad flag flags dash gash hash lash flash ash ashes jag hag sash fad fads lads add adds ads
gala hassle shed she he his is if did aid kid kids said hide hides side sides idea ideas
field fields fish shelf desk desks fade fades life lid lids lie lied lies like liked likes jail jails kale
leaf leg legs less lake lakes dish dishes skill skills skid feel feels feed field glee hike hikes ski skies
fake file filed files fig figs gift gifts sell sells jelly kill fill fills fiddle giggle hill hills disk
seed seeds deal deals ideal hail heal heel held field shield egg eggs age aged
red rule rules sure fire fired rise rises dirt drive drives rush ride rides dear deer fur rude hurt rug
rugs rag rags user users sugar hire hired hair here hear heard read reads ruler sir fresh fruit fair
juice shirt shirts rush draft drift dark dried large surf skirt rider hurry rail rails real
try toy yet eye stay tidy they key keys yes year years duty style type tie ties tight tea yard yell yellow
tiger itself sty shy dry fly fry thirty fifty sixty eighty dirty fry style sky stray truly ugly party
grey eight tired tray treat trees street rusty kitty stray dusty
two who own word words world wood woods wet low slow show snow window wild wide worth would work works
row rows grow glow slower flower follow towel tower power word sword wrote wolf wow owl
quiet quit quite queue quilt quote quotes equal equip squad squid square quest quests aqua
pie pies pet pets pay pays put pull push page paper post pool pot part park path pipe shop shops ship
spot step stop hope happy pepper people police quote pupil supply loop upper
move move vote voice very vast vase view visit vivid more mile milk most mind mood music memory meet mud
move moved movie mail male mark mask mom
cat cut cup cups cold cool cook cake call calls car cars clock class close clear could count cover
box fox mix six fix exit next text tax wax extra relax index axe flex expert
zoo zip zone size lazy maze prize dozen freeze fuzzy crazy zero jazz
bag bad bed big bit bus but boy book black blue bird bike bring baby back best best begin
nest net not new now nine noon nice name near need never nothing number banana bread brown nobody
summer winter morning evening monday friday garden kitchen market minute music river bridge planet
ocean forest island valley desert village window pencil rabbit kitten parent office doctor teacher
farmer worker student reader player singer dinner supper lunch breakfast coffee orange lemon apple
tomato potato carrot butter cheese bottle basket button pocket jacket blanket pillow mirror ladder
camera letter number answer question problem reason result moment matter member market method
simple quick quiet bright clean clever early easy empty fresh friendly gentle heavy honest lucky
narrow proud quick rapid smooth strong sudden tall thick thin warm wise young yellow purple silver
golden wooden careful useful helpful hopeful playful thankful
jump jumped jumps job jobs join joined joke jokes judge just joy journey june july
able about above across act action after again against air allow almost alone along already
always among amount angry another answer any anyone anything appear area arm army arrive art
attack aunt autumn avoid awake baby balance ball band bank base basic bath battle beach bean
bear beat beauty become bell belong belt bench beside better beyond bill bird birth bite bitter blade
blame blank blind block blood blow board boat body bone border borrow boss bottom bowl brain branch brave
breath brick brief broad brother brush build burn busy cabin cable calm camp candle canvas capital
captain card care carpet case castle catch cause ceiling center chain chair chalk chance charge chart
cheap check chest chicken chief child chin choice circle claim clay climb cloth cloud coast coat
coin collect color comfort common compare complete corner cotton couch cousin crowd crown cream crew
cross dance danger daughter dead debt decide deep degree delay depth design detail dinner direct
divide double dozen drama dream dress drink drop dust eager eagle earn ease east edge effort elbow
enemy energy enjoy enter equal error escape evil exact exist expect fact factor fair faith false
famous fancy fast fault favor fear feather fence fever fiber fierce final finger finish flame
flat float floor focus fold forest forget fork frame freedom friend front frost fuel funny future
gain game gate gather general giant glove goal gold grace grain grass grave green greet guard guess guest
guide habit hammer handle harbor harvest hat health heart heat height hello hero hidden hold hole holiday
honey honor horse host hotel hour huge human humor hunger hunt ice image inch income inside iron
item jar jewel kettle kind king kiss knee knife knock label labor lamp language laugh lawn layer lead
lesson level library limit liquid little loud love lower luck machine magic main manage map march
marble match meal measure medal melody metal middle mild mint modern money monkey month motor mouse
mouth muscle nail nation nature neck needle nephew nerve noble noise north nose note novel nurse
object ocean offer onion order origin outside oven owner pace pack pain paint pair palace palm panel
parcel pardon pass past pause peace pearl pen pencil pepper perfect permit person piano pick piece
pilot pink pitch plain plate pleasure plenty poem point polite pond poor popular port pour powder
praise press pretty price pride print prison prize profit proof public pump pupil purse puzzle
quarter queen rabbit race radio rain raise range rate raw razor reach ready record reflect remain
repair reply rest rhythm rice rich riddle ring ripe risk road rock roof room root rope rose rough
round royal rubber safe sail salt sample sand scale scene science score screen season seat secret
seed shade shadow shape share sharp sheep shell shine shoe shore short shoulder shower signal silence
silk silly sister skin skill sleep slide slope smile smoke snake soap soft soil soldier solid soup
south space spare speak speed spend spice spider spirit spoon sport spring stage stair stamp star
steam steel stem stick stone storm stove straw stream strength string strike struggle sugar suit
supper surface swim sword system table tail taste teach team tent term test thank theory thread
throat thumb ticket tide timber tiny title toast today toe tone tongue tool tooth topic total touch
tour towel town track trade travel treasure tribe trick trouble truck trunk trust truth tube tune
twin uncle union unit upon upper urban usual valley value vapor verb victory video village visit
vital voice volume wage wagon wait wall wander warm wash waste wave wealth weather wedding week weight
west wheat wheel whisper whole width wife wind wing winner wire wise wish woman wonder wool worry
wrist yard yesterday youth zebra
`;
  const seen = new Set();
  const WORDS = [];
  for (const w of RAW.split(/\s+/)) {
    if (w && !seen.has(w)) {
      seen.add(w);
      WORDS.push(w);
    }
  }
  if (typeof module === 'object' && module.exports) module.exports = WORDS;
  else root.WORDS = WORDS;
})(typeof window !== 'undefined' ? window : globalThis);
