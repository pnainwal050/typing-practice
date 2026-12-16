/*
 * Hindi typing course for the Kruti Dev 010 font (Remington Gail layout).
 * In Kruti Dev you type ordinary keyboard characters and the font draws them as Hindi,
 * so every exercise here is a string of keyboard characters (e.g. "dey" shows as कमल).
 * toUnicode() converts that text to real Hindi, for checks and for a preview when the font is missing.
 * Works as a browser global (window.KrutiCourse) and as a Node module.
 */
(function (root) {
  'use strict';

  /* ---------------- Kruti Dev -> Unicode ---------------- */

  // Longest sequences first. 'Z' (reph) and 'f' (ि) are reordered afterwards.
  const MAP = [
    ['AA', '॥'], ['³', 'ङ'], ['¥', 'ञ'], ['Å', 'ऊ'], ['¡', 'ँ'], ['vkW', 'ऑ'], ['vkS', 'औ'], ['vks', 'ओ'], ['vk', 'आ'], [',s', 'ऐ'], ['bZ', 'ई'],
    ['Dk', 'क'], ['[k', 'ख'], ['Xk', 'ग'], ['?k', 'घ'], ['Pk', 'च'], ['Tk', 'ज'], ['.k', 'ण'], ['Rk', 'त'], ['Fk', 'थ'],
    ['/k', 'ध'], ['Uk', 'न'], ['Ik', 'प'], ['Ck', 'ब'], ['Hk', 'भ'], ['Ek', 'म'], ['Yk', 'ल'], ['Ok', 'व'], ["'k", 'श'],
    ['"k', 'ष'], ['Lk', 'स'], ['{k', 'क्ष'],
    ['ks', 'ो'], ['kS', 'ौ'], ['kW', 'ॉ'],
    ['v', 'अ'], ['b', 'इ'], ['m', 'उ'], [',', 'ए'], ['_', 'ऋ'],
    ['d', 'क'], ['D', 'क्'], ['[', 'ख्'], ['x', 'ग'], ['X', 'ग्'], ['?', 'घ्'], ['p', 'च'], ['P', 'च्'], ['N', 'छ'],
    ['t', 'ज'], ['T', 'ज्'], ['>', 'झ'], ['V', 'ट'], ['B', 'ठ'], ['M', 'ड'], ['<', 'ढ'], ['.', 'ण्'], ['r', 'त'],
    ['R', 'त्'], ['F', 'थ्'], ['n', 'द'], ['/', 'ध्'], ['u', 'न'], ['U', 'न्'], ['i', 'प'], ['I', 'प्'], ['Q', 'फ'],
    ['c', 'ब'], ['C', 'ब्'], ['H', 'भ्'], ['e', 'म'], ['E', 'म्'], [';', 'य'], ['j', 'र'], ['y', 'ल'], ['Y', 'ल्'],
    ['G', 'ळ'], ['o', 'व'], ['O', 'व्'], ["'", 'श्'], ['"', 'ष्'], ['l', 'स'], ['L', 'स्'], ['g', 'ह'], ['{', 'क्ष्'],
    ['J', 'श्र'], ['K', 'ज्ञ'], ['=', 'त्र'], ['#', 'रु'], [':', 'रू'], [')', 'द्ध'], ['}', 'द्व'], ['|', 'द्य'],
    ['k', 'ा'], ['f', ''], ['h', 'ी'], ['q', 'ु'], ['w', 'ू'], ['`', 'ृ'], ['s', 'े'], ['S', 'ै'], ['a', 'ं'],
    ['%', 'ः'], ['W', 'ॅ'], ['~', '्'], ['z', '्र'], ['+', '़'], ['Z', ''],
    ['A', '।'], [']', ','], ['-', '.'], ['&', '-'], ['\\', '?'], ['@', '/'], ['(', ';'],
  ];
  const CONS = '[क-हक़-य़]़?';
  const MATRAS = '[ा-ौँ-ः]';

  function toUnicode(text) {
    let out = '';
    for (let i = 0; i < text.length; ) {
      let hit = null;
      for (const [k, u] of MAP) {
        if (text.startsWith(k, i)) {
          hit = [k, u];
          break;
        }
      }
      if (hit) {
        out += hit[1];
        i += hit[0].length;
      } else {
        out += text[i];
        i += 1;
      }
    }
    // ि is typed before its consonant (cluster): move it after.
    out = out.replace(new RegExp(`((?:${CONS}्)*${CONS})`, 'g'), '$1ि');
    // Reph (Z) is typed after its syllable: र् goes before that syllable.
    out = out.replace(new RegExp(`((?:${CONS}्)*${CONS}${MATRAS}*)`, 'g'), 'र्$1');
    return out.replace(/[]/g, '').normalize('NFC');
  }

  /* ---------------- Unicode -> Kruti Dev ---------------- */

  const FULL = {
    क: 'd', ख: '[k', ग: 'x', घ: '?k', ङ: '³', च: 'p', छ: 'N', ज: 't', झ: '>', ञ: '¥', ट: 'V', ठ: 'B', ड: 'M', ढ: '<', ण: '.k',
    त: 'r', थ: 'Fk', द: 'n', ध: '/k', न: 'u', प: 'i', फ: 'Q', ब: 'c', भ: 'Hk', म: 'e', य: ';', र: 'j', ल: 'y', व: 'o',
    श: "'k", ष: '"k', स: 'l', ह: 'g', ळ: 'G',
  };
  // Half forms that have their own key; other letters use the full letter + ~ (halant).
  const HALF = {
    क: 'D', ख: '[', ग: 'X', घ: '?', च: 'P', ज: 'T', ण: '.', त: 'R', थ: 'F', ध: '/', न: 'U', प: 'I', ब: 'C', भ: 'H', म: 'E',
    ल: 'Y', व: 'O', श: "'", ष: '"', स: 'L',
  };
  const SPECIAL = [['क्ष', '{k', '{'], ['त्र', '=', null], ['ज्ञ', 'K', null], ['श्र', 'J', null], ['द्ध', ')', null], ['द्व', '}', null], ['द्य', '|', null]];
  const VOWELS = { अ: 'v', आ: 'vk', इ: 'b', ई: 'bZ', उ: 'm', ऊ: 'Å', ऋ: '_', ए: ',', ऐ: ',s', ओ: 'vks', औ: 'vkS', ऑ: 'vkW' };
  const SIGNS = { 'ा': 'k', 'ी': 'h', 'ु': 'q', 'ू': 'w', 'ृ': '`', 'े': 's', 'ै': 'S', 'ो': 'ks', 'ौ': 'kS', 'ॉ': 'kW', 'ं': 'a', 'ँ': '¡', 'ः': '%', 'ॅ': 'W', '़': '+', '्': '~' };
  const PUNCT = { '।': 'A', '॥': 'AA', ',': ']', '.': '-', '?': '\\', '-': '&', ';': '(', '/': '@', '!': '!', ' ': ' ', '\n': '\n' };
  const isCons = (c) => c >= 'क' && c <= 'ह';

  /**
   * Convert Unicode Hindi to the keys typed in Kruti Dev 010. Returns { text, dropped }:
   * characters with no Kruti Dev key (English letters, quotes, brackets...) are dropped and counted.
   */
  function fromUnicode(input) {
    let s = String(input || '').normalize('NFD').replace(/[‌‍]/g, '');
    for (let d = 0; d < 10; d += 1) s = s.replace(new RegExp(String.fromCharCode(0x966 + d), 'g'), String(d));
    const C1 = '[क-ह]़?';
    // Reph: र् before a letter is typed after that letter's syllable (as Z).
    s = s.replace(new RegExp(`र्((?:${C1}्)*${C1}(?:्र)?[ा-ौँ-ः]*)`, 'g'), '$1');
    // ि is typed before its whole consonant cluster.
    s = s.replace(new RegExp(`((?:${C1}्)*${C1})ि`, 'g'), '$1');
    let out = '';
    let dropped = 0;
    for (let i = 0; i < s.length; ) {
      const c = s[i];
      if (c === '') { out += 'Z'; i += 1; continue; }
      if (c === '') { out += 'f'; i += 1; continue; }
      if (s.startsWith('रु', i)) { out += '#'; i += 2; continue; }
      if (s.startsWith('रू', i)) { out += ':'; i += 2; continue; }
      const sp = SPECIAL.find(([u]) => s.startsWith(u, i));
      if (sp) {
        i += sp[0].length;
        if (s[i] === '्' && isCons(s[i + 1] || '')) { out += sp[2] || sp[1] + '~'; i += 1; }
        else out += sp[1];
        continue;
      }
      if (isCons(c)) {
        let j = i + 1;
        const nukta = s[j] === '़' ? '+' : '';
        if (nukta) j += 1;
        if (s[j] === '्' && s[j + 1] === 'र' && s[j + 2] !== '्') {
          out += FULL[c] + nukta + 'z'; // rakar: प्र is "iz"
          i = j + 2;
        } else if (s[j] === '्' && isCons(s[j + 1] || '')) {
          out += (HALF[c] && !nukta ? HALF[c] : FULL[c] + nukta + '~'); // half letter in a cluster
          i = j + 1;
        } else {
          out += FULL[c] + nukta;
          i = j;
        }
        continue;
      }
      const v = VOWELS[c] || SIGNS[c] || PUNCT[c] || (/[0-9]/.test(c) ? c : null);
      if (v != null) out += v;
      else dropped += 1;
      i += 1;
    }
    return { text: out.replace(/ {2,}/g, ' ').replace(/ *\n */g, '\n').trim(), dropped };
  }

  const hasDevanagari = (s) => /[ऀ-ॿ]/.test(s);

  /**
   * Clean pasted Hindi for typing: drops AI chatter lines without Hindi, markdown and characters
   * Kruti Dev can't type, then converts to Kruti Dev keys. Text already in Kruti Dev is kept.
   */
  function cleanHindi(raw, { keepParagraphs = false } = {}) {
    const notes = [];
    let lines = String(raw || '').replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim()).filter(Boolean);
    const unicode = lines.some(hasDevanagari);
    if (unicode) {
      const before = lines.length;
      while (lines.length > 1 && !hasDevanagari(lines[0])) lines.shift();
      while (lines.length > 1 && !hasDevanagari(lines[lines.length - 1])) lines.pop();
      if (lines.length < before) notes.push('Removed extra lines added by the AI');
    }
    lines = lines.map((l) => l.replace(/\*\*|__|`|^#{1,6}\s+|^[-*•]\s+/g, '').replace(/[“”"‘’'«»()[\]{}]/g, '').trim()).filter(Boolean);
    if (keepParagraphs && lines.length > 1) notes.push(`Kept ${lines.length} paragraphs (press Enter between them)`);
    let text = lines.join(keepParagraphs ? '\n' : ' ');
    if (unicode) {
      const r = fromUnicode(text);
      text = r.text;
      notes.unshift('Converted the Hindi text to Kruti Dev keys');
      if (r.dropped) notes.push(`Removed ${r.dropped} character${r.dropped === 1 ? '' : 's'} that can't be typed in Kruti Dev (English letters, quotes, brackets...)`);
    } else {
      text = text.replace(/[^\x20-\x7E\n]/g, '');
    }
    text = text.replace(/ {2,}/g, ' ').replace(/ *\n */g, '\n').trim();
    return { text, notes };
  }

  /* ---------------- keyboard labels ---------------- */

  // What each key types in Kruti Dev: [without Shift, with Shift].
  const LABELS = {
    '`': ['ृ', '्'], 1: ['1', '!'], 2: ['2', '/'], 3: ['3', 'रु'], 4: ['4', '$'], 5: ['5', 'ः'], 6: ['6', '‘'], 7: ['7', '-'],
    8: ['8', '’'], 9: ['9', ';'], 0: ['0', 'द्ध'], '-': ['.', 'ऋ'], '=': ['त्र', '़'],
    q: ['ु', 'फ'], w: ['ू', 'ॅ'], e: ['म', 'म्'], r: ['त', 'त्'], t: ['ज', 'ज्'], y: ['ल', 'ल्'], u: ['न', 'न्'], i: ['प', 'प्'],
    o: ['व', 'व्'], p: ['च', 'च्'], '[': ['ख्', 'क्ष्'], ']': [',', 'द्व'], '\\': ['?', 'द्य'],
    a: ['ं', '।'], s: ['े', 'ै'], d: ['क', 'क्'], f: ['ि', 'थ्'], g: ['ह', 'ळ'], h: ['ी', 'भ्'], j: ['र', 'श्र'], k: ['ा', 'ज्ञ'],
    l: ['स', 'स्'], ';': ['य', 'रू'], "'": ['श्', 'ष्'],
    z: ['्र', 'र्'], x: ['ग', 'ग्'], c: ['ब', 'ब्'], v: ['अ', 'ट'], b: ['इ', 'ठ'], n: ['द', 'छ'], m: ['उ', 'ड'], ',': ['ए', 'ढ'],
    '.': ['ण्', 'झ'], '/': ['ध्', 'घ्'],
  };
  const SHIFTED = { '~': '`', '!': '1', '@': '2', '#': '3', '$': '4', '%': '5', '^': '6', '&': '7', '*': '8', '(': '9', ')': '0', _: '-', '+': '=', '{': '[', '}': ']', '|': '\\', ':': ';', '"': "'", '<': ',', '>': '.', '?': '/' };
  /** Hindi shown for one keystroke, e.g. 'f' -> 'ि', 'D' -> 'क्'. */
  function labelOf(ch) {
    if (ch === ' ') return 'Space';
    if (/[A-Z]/.test(ch)) return (LABELS[ch.toLowerCase()] || [])[1] || ch;
    if (SHIFTED[ch]) return (LABELS[SHIFTED[ch]] || [])[1] || ch;
    return (LABELS[ch] || [])[0] || ch;
  }

  /* ---------------- words and sentences (Kruti Dev | Hindi) ---------------- */

  const WORD_DATA = `
dj|कर dk|का dh|की ds|के ls|से gk|हा gh|ही ;k|या ;g|यह jgk|रहा jgh|रही jgs|रहे dgk|कहा dgh|कही dgs|कहे lkj|सार gkj|हार
dkj|कार jkg|राह fd|कि fdl|किस fdlh|किसी ldk|सका ldh|सकी lds|सके lgh|सही lkl|सास gka|हां jgsa|रहें dgsa|कहें ldsa|सकें
gj|हर lj|सर jl|रस lkjk|सारा lkjh|सारी lkjs|सारे dgha|कहीं ;gka|यहां fljk|सिरा lgk|सहा jkgh|राही ljl|सरस ;s|ये
ge|हम rqe|तुम ugha|नहीं esa|में ij|पर rd|तक og|वह os|वे tks|जो rks|तो dks|को yks|लो ikuh|पानी dey|कमल ued|नमक ty|जल
ljy|सरल jke|राम eu|मन ru|तन ou|वन uke|नाम dke|काम lqj|सुर jkt|राज rkt|ताज ekrk|माता firk|पिता iqy|पुल eqag|मुंह ikl|पास
tgka|जहां ogka|वहां dgka|कहां ehy|मील rhj|तीर ihyk|पीला uhyk|नीला iwjk|पूरा twrk|जूता ;gh|यही ogh|वही lwjt|सूरज pkj|चार
pyuk|चलना pk;|चाय dye|कलम eksj|मोर rksrk|तोता iy|पल pkdw|चाकू yky|लाल ekyh|माली rsy|तेल iwjh|पूरी pqi|चुप tsy|जेल jsy|रेल
lkspk|सोचा lksuk|सोना jksuk|रोना pyks|चलो fy;k|लिया fd;k|किया tkuk|जाना ysuk|लेना gksuk|होना gksrk|होता gksrh|होती
gksrs|होते jgrk|रहता dgrk|कहता pyrk|चलता lquk|सुना ysfdu|लेकिन ftl|जिस jkr|रात ikik|पापा gok|हवा ihrk|पीता ekuo|मानव
iqjkuk|पुराना u;k|नया le;|समय lkeku|सामान fdlku|किसान tehu|जमीन
vki|आप vkt|आज vius|अपने vxj|अगर vc|अब mlh|उसी ml|उस mu|उन mudk|उनका bl|इस bu|इन budk|इनका ,d|एक x;k|गया x;s|गये
cgqr|बहुत cgu|बहन ckr|बात ckn|बाद cqjk|बुरा nks|दो nl|दस fnu|दिन fny|दिल nsj|देर nsuk|देना fn;k|दिया nwj|दूर nw/k|दूध
/ku|धन /kwi|धूप ckny|बादल ckx|बाग uxj|नगर izse|प्रेम izdkj|प्रकार xzke|ग्राम fiz;|प्रिय ck.k|बाण izk.k|प्राण xq.k|गुण
ok.kh|वाणी /kkjk|धारा /khjs|धीरे /;ku|ध्यान mlus|उसने bruk|इतना mruk|उतना fdruk|कितना tc|जब rc|तब dc|कब lc|सब vkx|आग
vk;k|आया ckgj|बाहर vanj|अंदर ckrsa|बातें ckyd|बालक ckfydk|बालिका nqdku|दुकान lqanj|सुंदर xkao|गांव unh|नदी vkleku|आसमान
mn;|उदय ;ksx|योग djrs|करते djuk|करना cuk|बना pkoy|चावल xsan|गेंद nh|दी lqcg|सुबह pkfg,|चाहिए vknj|आदर lnk|सदा
cksyuk|बोलना de|कम nwljk|दूसरा vxys|अगले
gS|है gSa|हैं eSa|मैं vkSj|और ,slk|ऐसा ,slh|ऐसी tSls|जैसे dSls|कैसे ekSle|मौसम lkS|सौ dkSu|कौन D;k|क्या D;ksa|क्यों
Ldwy|स्कूल jkLrk|रास्ता rqEgkjk|तुम्हारा rqEgsa|तुम्हें mUgsa|उन्हें lR;|सत्य vU;|अन्य iRrk|पत्ता dqRrk|कुत्ता fcYyh|बिल्ली
jkT;|राज्य lTtu|सज्जन cPps|बच्चे cPpk|बच्चा lPpk|सच्चा /kU;okn|धन्यवाद dk;Z|कार्य /keZ|धर्म deZ|कर्म ioZr|पर्वत lw;Z|सूर्य
vkSjr|औरत vkbZ|आई xbZ|गई ubZ|नई dbZ|कई nksLr|दोस्त iqLrd|पुस्तक iwoZ|पूर्व gwa|हूं esjs|मेरे esjk|मेरा esjh|मेरी gekjk|हमारा
gekjh|हमारी dksbZ|कोई drZO;|कर्तव्य lEeku|सम्मान e/;|मध्य
Hkkjr|भारत Hkh|भी HkkbZ|भाई lHkh|सभी Hkkstu|भोजन eNyh|मछली vPNk|अच्छा NksVk|छोटा cM+k|बड़ा isM+|पेड़ lM+d|सड़क <ksy|ढोल
>hy|झील le>|समझ Fkk|था Fkh|थी Fks|थे lkFk|साथ gkFk|हाथ iRFkj|पत्थर 'kgj|शहर 'kke|शाम 'kfDr|शक्ति 'kCn|शब्द f'k{kk|शिक्षा
ijh{kk|परीक्षा Qy|फल Qwy|फूल [kkuk|खाना [ksy|खेल [kq'k|खुश ?kj|घर ?kM+h|घड़ी ?kkl|घास vfXu|अग्नि Kku|ज्ञान fo'okl|विश्वास
Jh|श्री fe=|मित्र i=|पत्र fVdV|टिकट Vksih|टोपी BaMk|ठंडा mBk|उठा cSBk|बैठा Nr|छत Mj|डर <kbZ|ढाई ikB|पाठ ns'k|देश fo'kky|विशाल
Hkk"kk|भाषा eq>s|मुझे fy[kk|लिखा [ksrksa|खेतों lQyrk|सफलता lCth|सब्जी Nk;k|छाया Mkfy,|डालिए 'kksHkk|शोभा ckfj'k|बारिश
ikB'kkyk|पाठशाला LokLF;|स्वास्थ्य vf/kdkj|अधिकार ?kweuk|घूमना [kq'kh|खुशी Hk;|भय fp=|चित्र {ks=|क्षेत्र
xq#|गुरु :i|रूप #d|रुक #dks|रुको e\`R;q|मृत्यु x\`g|गृह i\`Foh|पृथ्वी o\`{k|वृक्ष e#LFky|मरुस्थल
`;

  const SENTENCE_DATA = [
    ['eSa vkt Ldwy tk jgk gwaA', 'मैं आज स्कूल जा रहा हूं।'],
    ['esjs firk ,d fdlku gSaA', 'मेरे पिता एक किसान हैं।'],
    ['ekrk us vkt pkoy cuk, gSaA', 'माता ने आज चावल बनाए हैं।'],
    ['cPps lqcg ;ksx djrs gSaA', 'बच्चे सुबह योग करते हैं।'],
    ['vkt ekSle cgqr lqanj gSA', 'आज मौसम बहुत सुंदर है।'],
    ['jke vkSj lhrk ou esa x;sA', 'राम और सीता वन में गये।'],
    ['ge lc dks le; ij dke djuk pkfg,A', 'हम सब को समय पर काम करना चाहिए।'],
    ['unh esa ikuh de gks x;k gSA', 'नदी में पानी कम हो गया है।'],
    ['esjk xkao ioZr ds ikl gSA', 'मेरा गांव पर्वत के पास है।'],
    ['mlus vius nksLr dks ,d iqLrd nhA', 'उसने अपने दोस्त को एक पुस्तक दी।'],
    ['lw;Z iwoZ ls mn; gksrk gSA', 'सूर्य पूर्व से उदय होता है।'],
    ['lnk lR; cksyuk pkfg,A', 'सदा सत्य बोलना चाहिए।'],
    ['ge vius ekrk firk dk vknj djrs gSaA', 'हम अपने माता पिता का आदर करते हैं।'],
    ['Hkkjr ,d fo\'kky ns\'k gSA', 'भारत एक विशाल देश है।'],
    ['lqcg dh rktk gok LokLF; ds fy, vPNh gksrh gSA', 'सुबह की ताजा हवा स्वास्थ्य के लिए अच्छी होती है।'],
    ['f\'k{kk gj cPps dk vf/kdkj gSA', 'शिक्षा हर बच्चे का अधिकार है।'],
    ['isM+ gesa Nk;k vkSj Qy nsrs gSaA', 'पेड़ हमें छाया और फल देते हैं।'],
    ['pk; esa phuh de Mkfy,A', 'चाय में चीनी कम डालिए।'],
    ['fdlku [ksrksa esa esgur djrs gSaA', 'किसान खेतों में मेहनत करते हैं।'],
    ['gesa ikuh dh cpr djuh pkfg,A', 'हमें पानी की बचत करनी चाहिए।'],
    ['jkr dks vkleku esa rkjs pedrs gSaA', 'रात को आसमान में तारे चमकते हैं।'],
    ['esjs fe= us eq>s ,d i= fy[kkA', 'मेरे मित्र ने मुझे एक पत्र लिखा।'],
    ['ckfj\'k ds ckn ekSle lqgkuk gks x;kA', 'बारिश के बाद मौसम सुहाना हो गया।'],
    ['Kku ls cM+k dksbZ /ku ugha gSA', 'ज्ञान से बड़ा कोई धन नहीं है।'],
    ['o`{k i`Foh dh \'kksHkk gSaA', 'वृक्ष पृथ्वी की शोभा हैं।'],
    ['le; dk lnqi;ksx djuk lQyrk dh dqath gSA', 'समय का सदुपयोग करना सफलता की कुंजी है।'],
    ['cktkj ls lCth ys vkvksA', 'बाजार से सब्जी ले आओ।'],
    ['gekjh ikB\'kkyk esa ,d cM+k iqLrdky; gSA', 'हमारी पाठशाला में एक बड़ा पुस्तकालय है।'],
    ['xq# dk lEeku djuk gekjk drZO; gSA', 'गुरु का सम्मान करना हमारा कर्तव्य है।'],
    ['LoPNrk ls chekfj;ka nwj jgrh gSaA', 'स्वच्छता से बीमारियां दूर रहती हैं।'],
  ];

  const WORDS = WORD_DATA.trim().split(/\s+/).map((p) => {
    const [k, u] = p.split('|');
    return { k, u };
  });
  const SENTENCES = SENTENCE_DATA.map(([k, u]) => ({ k, u }));

  /* ---------------- lessons ---------------- */

  const UNITS = [
    { id: 1, title: 'Home row (मध्य पंक्ति)', text: 'Fingers rest on A S D F and J K L ;, which type ं े क ि and र ा स य, plus G and H for ह and ी.' },
    { id: 2, title: 'Top row (ऊपरी पंक्ति)', text: 'Reach up for म प त न ज ल व च and the matras ु ू.' },
    { id: 3, title: 'Bottom row (निचली पंक्ति)', text: 'Reach down for अ उ ब ए ग इ द, ्र and the half letters ण् ध्.' },
    { id: 4, title: 'Shift: half letters and reph', text: 'Shift gives ै and । and the half letters used in joined letters (संयुक्त अक्षर).' },
    { id: 5, title: 'More letters', text: 'भ थ श ष फ ख क्ष घ छ ट ठ ड ढ झ ज्ञ श्र त्र: letters typed with Shift or with two keys.' },
    { id: 6, title: 'Real typing', text: 'Signs like रु रू ृ, then common words and full Hindi sentences.' },
  ];

  const L = (unit, id, title, kind, keys, tip) => ({ unit, id, title, kind, keys, tip });
  const RAW = [
    L(1, 'k-fj', 'ि and र (F, J)', 'letters', 'fj', 'Rest your left index finger on F and your right index finger on J. In Kruti Dev, F types the ि matra and J types र. Note: ि is typed BEFORE its letter: रि is typed "fj".'),
    L(1, 'k-dk', 'क and ा (D, K)', 'letters', 'dk', 'Middle fingers on D and K. D is क, K is the ा matra, so का is "dk".'),
    L(1, 'k-sl', 'े and स (S, L)', 'letters', 'sl', 'Ring fingers on S and L. S is the े matra, L is स: से is "ls".'),
    L(1, 'k-a;', 'ं and य (A, ;)', 'letters', 'a;', 'Little fingers on A and ;. A gives the anusvara ं, ; gives य.'),
    L(1, 'k-gh', 'ह and ी (G, H)', 'letters', 'gh', 'Index fingers slide in: G is ह, H is the ी matra. ही is "gh".'),
    L(1, 'k-home', 'Home row review', 'review', '', 'All home-row keys together: कर, का, की, के, से, रहा, कहा, सारा...'),
    L(2, 'k-ei', 'म and प (E, I)', 'letters', 'ei', 'Middle fingers reach up: E is म, I is प.'),
    L(2, 'k-ru', 'त and न (R, U)', 'letters', 'ru', 'Index fingers reach up: R is त, U is न.'),
    L(2, 'k-ty', 'ज and ल (T, Y)', 'letters', 'ty', 'Index fingers reach up and in: T is ज, Y is ल.'),
    L(2, 'k-wo', 'ू and व (W, O)', 'letters', 'wo', 'Ring fingers reach up: W is the ू matra, O is व. With K and S they also make ो ("ks") and ौ ("kS").'),
    L(2, 'k-qp', 'ु and च (Q, P)', 'letters', 'qp', 'Little fingers reach up: Q is the ु matra, P is च.'),
    L(2, 'k-top', 'Top row review', 'review', '', 'Home and top rows together: हम, तुम, नहीं, में, पानी, कमल...'),
    L(3, 'k-vm', 'अ and उ (V, M)', 'letters', 'vm', 'Index fingers reach down: V is अ, M is उ. आ is "vk": अ followed by ा.'),
    L(3, 'k-c,', 'ब and ए (C, comma)', 'letters', 'c,', 'Middle fingers reach down: C is ब, the comma key is ए. (The Hindi comma is on the ] key.)'),
    L(3, 'k-x.', 'ग and ण (X, period)', 'letters', 'x.', 'Ring fingers reach down: X is ग, the period key is half ण्; full ण is ".k".'),
    L(3, 'k-z/', '्र and ध (Z, slash)', 'letters', 'z/', 'Little fingers reach down: Z adds ्र under a letter (प्र is "iz"), slash is half ध्; full ध is "/k".'),
    L(3, 'k-bn', 'इ and द (B, N)', 'letters', 'bn', 'Index fingers reach down: B is इ, N is द. ई is "bZ" (you will meet Shift+Z soon).'),
    L(3, 'k-low', 'Bottom row review', 'review', '', 'All three rows together: आप, आज, अपने, बहुत, दिन, प्रेम...'),
    L(4, 'k-SA', 'ै and । (Shift+S, Shift+A)', 'letters', 'SA', 'Hold Shift: Shift+S is the ै matra, Shift+A is the full stop । (पूर्ण विराम). है is "gS".'),
    L(4, 'k-DLE', 'क् स् म् (Shift+D, L, E)', 'letters', 'DLE', 'Shift gives half letters for joined letters: क्या is "D;k", स्कूल is "Ldwy", तुम्हें is "rqEgsa".'),
    L(4, 'k-RUY', 'त् न् ल् (Shift+R, U, Y)', 'letters', 'RUY', 'More half letters: पत्ता is "iRrk", अन्य is "vU;", बिल्ली is "fcYyh".'),
    L(4, 'k-TIP', 'ज् प् च् (Shift+T, I, P)', 'letters', 'TIP', 'Half ज् प् च्: राज्य is "jkT;", बच्चा is "cPpk".'),
    L(4, 'k-ZO', 'र् (reph) and व् (Shift+Z, O)', 'letters', 'ZO', 'Shift+Z puts र् above a letter, and is typed AFTER that letter: धर्म is "/keZ", सूर्य is "lw;Z". Shift+O is half व्.'),
    L(4, 'k-shift', 'Shift review', 'review', '', 'Words and first sentences with ै । and half letters.'),
    L(5, 'k-VBN', 'ट ठ छ (Shift+V, B, N)', 'letters', 'VBN', 'Shift+V is ट, Shift+B is ठ, Shift+N is छ.'),
    L(5, 'k-M<>', 'ड ढ झ and nukta', 'letters', 'M<>+', 'Shift+M is ड, Shift+comma is ढ, Shift+period is झ. Shift+= adds the nukta ़: ड़ is "M+".'),
    L(5, 'k-HF', 'भ and थ (Shift+H, F)', 'letters', 'HF', 'Shift+H is half भ् and Shift+F is half थ्. Add K (ा) for the full letter: भ is "Hk", थ is "Fk".'),
    L(5, 'k-sh', 'श ष फ (\', ", Shift+Q)', 'letters', '\'"Q', 'The \' key is half श् and Shift+\' is half ष्: श is "\'k", ष is ""k". Shift+Q is फ.'),
    L(5, 'k-kh', 'ख क्ष घ ग्', 'letters', '[{?X', '[ is half ख् (ख is "[k"), Shift+[ is half क्ष् (क्ष is "{k"), Shift+/ is half घ् (घ is "?k"), Shift+X is half ग्.'),
    L(5, 'k-JK=', 'श्र ज्ञ त्र (Shift+J, K, =)', 'letters', 'JK=', 'Ready-made joined letters: Shift+J is श्र, Shift+K is ज्ञ, and = is त्र.'),
    L(5, 'k-more', 'All letters review', 'review', '', 'Every letter of the Kruti Dev layout in words and sentences.'),
    L(6, 'k-sign', 'रु रू ृ (#, :, `)', 'letters', '#:`', 'Shift+3 is रु, Shift+; is रू, and the ` key adds ृ: पृथ्वी is "i`Foh".'),
    L(6, 'k-words', 'Common words', 'words', '', 'The most common Hindi words. Try to type whole words smoothly.'),
    L(6, 'k-sent', 'Sentences', 'sentences', '', 'Full Hindi sentences ending with ।.'),
    L(6, 'k-final', 'Final passage', 'paragraph', '', 'A longer passage to finish the course, like a typing exam.'),
  ];

  const LESSONS = [];
  {
    let known = '';
    RAW.forEach((l, index) => {
      for (const ch of l.keys) if (!known.includes(ch)) known += ch;
      LESSONS.push({ ...l, index, number: index + 1, known, caps: false, wpm: Math.round(5 + index * 0.6), acc: 92 });
    });
  }
  const byId = (id) => LESSONS.find((l) => l.id === id);
  const allowedChars = (lesson) => new Set(' ' + lesson.known);
  const fits = (lesson, s) => [...s].every((c) => c === ' ' || lesson.known.includes(c));
  const wordsFor = (lesson) => WORDS.filter((w) => fits(lesson, w.k)).map((w) => w.k);
  const sentencesFor = (lesson) => SENTENCES.filter((s) => fits(lesson, s.k)).map((s) => s.k);
  const hasWords = (lesson) => wordsFor(lesson).length >= 6;

  const STEP_INFO = {
    new: { title: 'New keys', text: 'Each new key on its own, then together.' },
    mix: { title: 'Key groups', text: 'The new keys mixed with the keys you already know.' },
    words: { title: 'Words', text: 'Hindi words using only keys you have learned.' },
    sentences: { title: 'Sentences', text: 'Full Hindi sentences.' },
    check: { title: 'Lesson check', text: 'Reach the target to pass the lesson and earn stars.' },
  };

  function stepsFor(lesson) {
    let ids;
    if (lesson.kind === 'letters') ids = hasWords(lesson) ? ['new', 'mix', 'words', 'check'] : ['new', 'mix', 'check'];
    else if (lesson.kind === 'review') ids = sentencesFor(lesson).length >= 3 ? ['words', 'sentences', 'check'] : ['words', 'mix', 'check'];
    else if (lesson.kind === 'words') ids = ['words', 'check'];
    else if (lesson.kind === 'sentences') ids = ['sentences', 'check'];
    else ids = ['check'];
    return ids.map((id) => ({ id, ...STEP_INFO[id] }));
  }

  /* ---------------- text generation ---------------- */

  const pick = (arr, rand) => arr[Math.floor(rand() * arr.length)];
  function fill(make, len) {
    const out = [];
    let n = 0;
    let guard = 0;
    while (n < len && guard++ < 3000) {
      const t = make();
      if (!t) continue;
      out.push(t);
      n += t.length + 1;
    }
    return out.join(' ');
  }

  function newKeysText(lesson, rand) {
    const keys = [...lesson.keys];
    const parts = [];
    for (const k of keys) parts.push(k + k + k, k + k + k, `${k} ${k}`);
    for (let i = 0; i < 8; i += 1) {
      let g = '';
      const n = 2 + Math.floor(rand() * 3);
      for (let j = 0; j < n; j += 1) g += pick(keys, rand);
      parts.push(g);
    }
    return parts.join(' ');
  }

  function groupsText(lesson, len, rand, weak) {
    const pool = [...lesson.known];
    const focus = [...lesson.keys, ...(weak || []).filter((k) => lesson.known.includes(k))];
    return fill(() => {
      const n = 2 + Math.floor(rand() * 3);
      let g = '';
      for (let i = 0; i < n; i += 1) g += focus.length && rand() < 0.5 ? pick(focus, rand) : pick(pool, rand);
      return g;
    }, len);
  }

  function wordsText(lesson, len, rand, weak, { top } = {}) {
    let list = wordsFor(lesson);
    if (top) list = list.slice(0, top);
    const focus = [...lesson.keys, ...(weak || [])];
    const weight = (w) => 1 + (focus.some((c) => w.includes(c)) ? 3 : 0);
    let prev = '';
    return fill(() => {
      let total = 0;
      for (const w of list) total += weight(w);
      let r = rand() * total;
      let w = list[list.length - 1];
      for (const x of list) {
        r -= weight(x);
        if (r < 0) {
          w = x;
          break;
        }
      }
      if (w === prev && list.length > 1) return null;
      prev = w;
      return w;
    }, len);
  }

  function sentencesText(lesson, len, rand) {
    const list = sentencesFor(lesson);
    if (!list.length) return '';
    let i = Math.floor(rand() * list.length);
    return fill(() => list[i++ % list.length], len);
  }

  const CHECK_LENGTH = { 1: 120, 2: 150, 3: 170, 4: 190, 5: 200, 6: 260 };

  function buildStep(lesson, stepId, opts = {}) {
    const rand = opts.rand || Math.random;
    const weak = opts.weak || [];
    const len = lesson.kind === 'paragraph' ? 380 : CHECK_LENGTH[lesson.unit];
    switch (stepId) {
      case 'new':
        return newKeysText(lesson, rand);
      case 'mix':
        return groupsText(lesson, 100, rand, weak);
      case 'words':
        return wordsText(lesson, 120, rand, weak, lesson.kind === 'words' ? { top: 160 } : {});
      case 'sentences':
        return sentencesText(lesson, 170, rand) || wordsText(lesson, 170, rand, weak);
      case 'check':
      default: {
        if (lesson.kind === 'sentences' || lesson.kind === 'paragraph') return sentencesText(lesson, len, rand);
        if (!hasWords(lesson)) return groupsText(lesson, len, rand, weak);
        // Later lessons mix words with whole sentences when enough sentences fit.
        const sents = sentencesFor(lesson);
        if (sents.length >= 3 && lesson.unit >= 4) return `${wordsText(lesson, len / 2, rand, weak)} ${sentencesText(lesson, len / 2, rand)}`;
        return wordsText(lesson, len, rand, weak);
      }
    }
  }

  function weakDrill(lesson, weak, opts = {}) {
    const rand = opts.rand || Math.random;
    const focus = { ...lesson, keys: weak.join('') };
    const a = groupsText(focus, 80, rand, []);
    const b = hasWords(lesson) ? wordsText(focus, 140, rand, []) : groupsText(focus, 100, rand, []);
    return `${a} ${b}`;
  }

  function starsFor(lesson, results) {
    const { wpm, accuracy } = results;
    if (accuracy < lesson.acc || wpm < lesson.wpm) return 0;
    if (accuracy >= 99 && wpm >= lesson.wpm * 1.6) return 3;
    if (accuracy >= 96 && wpm >= lesson.wpm * 1.3) return 2;
    return 1;
  }

  function placementUnlock({ wpm, accuracy }) {
    const lastOfUnit = (u) => LESSONS.filter((l) => l.unit === u).pop().index;
    if (accuracy < 90) return -1;
    if (wpm >= 30) return LESSONS.length - 1;
    if (wpm >= 22) return lastOfUnit(4);
    if (wpm >= 15) return lastOfUnit(3);
    if (wpm >= 8) return lastOfUnit(1);
    return -1;
  }

  const KrutiCourse = {
    id: 'kruti',
    UNITS, LESSONS, WORDS, SENTENCES, LABELS,
    byId, allowedChars, stepsFor, buildStep, weakDrill, starsFor, placementUnlock, wordsFor, sentencesFor,
    toUnicode, fromUnicode, cleanHindi, hasDevanagari, labelOf,
    placementText: (rand = Math.random) => sentencesText(LESSONS[LESSONS.length - 1], 500, rand),
  };
  if (typeof module === 'object' && module.exports) module.exports = KrutiCourse;
  else root.KrutiCourse = KrutiCourse;
})(typeof window !== 'undefined' ? window : globalThis);
