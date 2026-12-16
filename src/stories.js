/*
 * Quotes and stories for the Library.
 * Quotes: short lines with their source. Hindi is written in normal (Unicode) Hindi and
 * converted to Kruti Dev keys by the app.
 * Stories: long texts typed one part at a time over several sessions. They are original
 * stories written for this app (the Hindi ones retell well-known folk tales).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Stories = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const QUOTES_EN = [
    ['Ask not what your country can do for you, ask what you can do for your country.', 'John F. Kennedy, 1961'],
    ['The only thing we have to fear is fear itself.', 'Franklin D. Roosevelt, 1933'],
    ["That's one small step for man, one giant leap for mankind.", 'Neil Armstrong, 1969'],
    ['Injustice anywhere is a threat to justice everywhere.', 'Martin Luther King Jr.'],
    ['Arise, awake, and stop not till the goal is reached.', 'Swami Vivekananda'],
    ['At the stroke of the midnight hour, when the world sleeps, India will awake to life and freedom.', 'Jawaharlal Nehru, 1947'],
    ['To be, or not to be, that is the question.', 'William Shakespeare, Hamlet'],
    ["All the world's a stage, and all the men and women merely players.", 'William Shakespeare, As You Like It'],
    ['Brevity is the soul of wit.', 'William Shakespeare, Hamlet'],
    ['It was the best of times, it was the worst of times.', 'Charles Dickens, A Tale of Two Cities'],
    ['The pen is mightier than the sword.', 'Edward Bulwer-Lytton'],
    ['I think, therefore I am.', 'Rene Descartes'],
    ['The unexamined life is not worth living.', 'Socrates, in Plato\'s Apology'],
    ['Genius is one percent inspiration and ninety-nine percent perspiration.', 'Thomas Edison'],
    ['Imagination is more important than knowledge.', 'Albert Einstein, 1929'],
    ['Stay hungry, stay foolish.', 'Steve Jobs, 2005'],
    ['Float like a butterfly, sting like a bee.', 'Muhammad Ali'],
    ['Early to bed and early to rise, makes a man healthy, wealthy, and wise.', "Benjamin Franklin, Poor Richard's Almanack"],
    ['Well done is better than well said.', "Benjamin Franklin, Poor Richard's Almanack"],
    ['We shall fight on the beaches, we shall fight on the landing grounds, we shall never surrender.', 'Winston Churchill, 1940'],
    ['The journey of a thousand miles begins with a single step.', 'Lao Tzu, Tao Te Ching'],
    ['Practice makes perfect.', 'Proverb'],
    ['Slow and steady wins the race.', "Aesop's fable"],
    ['Actions speak louder than words.', 'Proverb'],
    ['Where there is a will, there is a way.', 'Proverb'],
    ['Rome was not built in a day.', 'Proverb'],
    ['A stitch in time saves nine.', 'Proverb'],
    ['Little drops of water make the mighty ocean.', 'Proverb'],
  ];

  const QUOTES_HI = [
    ['करत करत अभ्यास के जड़मति होत सुजान। रसरी आवत जात ते सिल पर परत निसान।', 'वृंद'],
    ['काल करे सो आज कर, आज करे सो अब। पल में परलय होएगी, बहुरि करेगा कब।', 'कबीर'],
    ['धीरे धीरे रे मना, धीरे सब कुछ होय। माली सींचे सौ घड़ा, ऋतु आए फल होय।', 'कबीर'],
    ['बुरा जो देखन मैं चला, बुरा न मिलिया कोय। जो दिल खोजा आपना, मुझसे बुरा न कोय।', 'कबीर'],
    ['स्वराज मेरा जन्मसिद्ध अधिकार है और मैं इसे लेकर रहूंगा।', 'बाल गंगाधर तिलक'],
    ['तुम मुझे खून दो, मैं तुम्हें आज़ादी दूंगा।', 'सुभाष चंद्र बोस'],
    ['जय जवान, जय किसान।', 'लाल बहादुर शास्त्री'],
    ['सत्यमेव जयते।', 'मुण्डक उपनिषद'],
    ['कर्म करते रहो, फल की चिंता मत करो।', 'भगवद्गीता का भाव'],
    ['जहां चाह, वहां राह।', 'लोकोक्ति'],
    ['बूंद बूंद से घड़ा भरता है।', 'लोकोक्ति'],
    ['जैसी करनी, वैसी भरनी।', 'लोकोक्ति'],
    ['अधजल गगरी छलकत जाय।', 'लोकोक्ति'],
    ['अब पछताए होत क्या, जब चिड़िया चुग गई खेत।', 'लोकोक्ति'],
    ['दूर के ढोल सुहावने होते हैं।', 'लोकोक्ति'],
    ['नाच न जाने आंगन टेढ़ा।', 'लोकोक्ति'],
    ['आम के आम, गुठलियों के दाम।', 'लोकोक्ति'],
    ['एक और एक ग्यारह होते हैं।', 'लोकोक्ति'],
    ['मन के हारे हार है, मन के जीते जीत।', 'लोकोक्ति'],
    ['परिश्रम ही सफलता की कुंजी है।', 'सुविचार'],
  ];

  const QUOTES = [
    ...QUOTES_EN.map(([text, source], i) => ({ id: `q-en-${i}`, lang: 'en', text, source })),
    ...QUOTES_HI.map(([text, source], i) => ({ id: `q-hi-${i}`, lang: 'hi', text, source })),
  ];

  const STORIES = [
    {
      id: 's-lighthouse',
      lang: 'en',
      title: 'The Lighthouse Clock',
      difficulty: 'normal',
      text: [
        'On a rocky island at the edge of the bay stood an old lighthouse, and in the lighthouse lived a keeper named Elias. Every evening at sunset he climbed one hundred and twelve steps, wound the great clock that turned the lamp, and watched the beam sweep across the dark water. Ships that passed the island trusted that light more than any map, because it had never failed in forty years.',
        'One winter night the clock stopped. Elias heard the silence before he saw it. The gears that had ticked all his life were still, and the lamp sat frozen, pointing at nothing. Far out at sea he could see the lights of a fishing boat moving slowly toward the reef. He had perhaps an hour before it reached the rocks.',
        'Elias opened the case and found the problem at once: a small brass spring had snapped in two. He had no spare. The supply boat would not come for another week. He sat down on the cold floor, held the broken pieces in his hand, and tried to think the way his father had taught him, slowly and one step at a time.',
        'If the clock could not turn the lamp, then someone else would have to. He took off the drive chain, tied a rope to the handle of the lamp, and began to pull. One full turn every twenty seconds, his father had said, no faster and no slower. Elias counted the seconds out loud, and the beam began to move again across the waves.',
        'He turned the lamp all night. His arms burned and his hands blistered, but he did not stop counting. Near midnight the fishing boat changed its course, swung wide around the reef and slipped safely into the harbour. Elias kept turning until the sky grew pale and the sun took over his job.',
        'A week later the supply boat brought a new spring, and with it came the captain of the fishing boat. He had climbed all one hundred and twelve steps to shake the keeper\'s hand. Elias only smiled and said that the light had done the work. But from that day on, he always kept two spare springs in his pocket, just in case.',
      ].join('\n'),
    },
    {
      id: 's-typist',
      lang: 'en',
      title: 'Meera Learns to Type',
      difficulty: 'easy',
      text: [
        'Meera wanted a job in the district office, and the job needed typing at thirty words a minute. On her first try she typed eleven. She looked at the keys after every letter, and her fingers wandered across the keyboard like lost travellers. Her brother laughed and said that some people were simply not made for typing.',
        'Meera did not answer him. That night she found an old typing chart, stuck it on the wall above the desk, and put a small piece of tape on the F and J keys so her fingers could find home without looking. She practised the home row for twenty minutes, then went to sleep with the letters dancing behind her eyes.',
        'The first week was slow and boring. She typed the same lines again and again: sad lads, a glass, all fall. Her speed went from eleven to fourteen. In the second week she learned the top row, and her speed fell back to twelve because every new key felt strange. She almost gave up, but she remembered that a new key always feels strange at first.',
        'By the end of the first month Meera could type without looking at all. She covered her hands with a cloth to prove it to herself. Her speed was twenty two words a minute, and more importantly, her mistakes were few. She had learned that slow and correct typing becomes fast typing, but fast and careless typing never becomes correct.',
        'On the day of the test the room was quiet except for the sound of keys. Meera took a deep breath, placed her fingers on the home row, and began. She did not rush. When the timer ended she had typed thirty four words a minute with only two small mistakes. Her brother, waiting outside, asked how it went. Meera just smiled and said that some people are made for typing after all.',
      ].join('\n'),
    },
    {
      id: 's-lakadhara',
      lang: 'hi',
      title: 'ईमानदार लकड़हारा',
      difficulty: 'easy',
      text: [
        'एक गांव में रामू नाम का एक गरीब लकड़हारा रहता था। वह रोज सुबह जंगल जाता, लकड़ियां काटता और शाम को उन्हें बाजार में बेच देता। उसकी कमाई बहुत कम थी, पर वह हमेशा सच बोलता था और किसी का कुछ नहीं लेता था।',
        'एक दिन वह नदी के किनारे एक पेड़ की डाल काट रहा था। अचानक उसकी कुल्हाड़ी हाथ से छूटकर गहरे पानी में गिर गई। रामू बहुत दुखी हुआ। वह किनारे पर बैठकर रोने लगा, क्योंकि उसके पास दूसरी कुल्हाड़ी खरीदने के पैसे नहीं थे।',
        'तभी नदी से एक देवी प्रकट हुईं। उन्होंने रामू से रोने का कारण पूछा। रामू ने सारी बात बता दी। देवी ने पानी में डुबकी लगाई और सोने की एक कुल्हाड़ी लेकर आईं। रामू ने सिर हिलाकर कहा कि यह मेरी कुल्हाड़ी नहीं है।',
        'देवी फिर पानी में गईं और इस बार चांदी की कुल्हाड़ी लेकर आईं। रामू ने फिर मना कर दिया। तीसरी बार देवी लोहे की पुरानी कुल्हाड़ी लेकर आईं। उसे देखते ही रामू खुश हो गया और बोला कि हां, यही मेरी कुल्हाड़ी है।',
        'देवी रामू की ईमानदारी से बहुत प्रसन्न हुईं। उन्होंने उसे उसकी लोहे की कुल्हाड़ी के साथ सोने और चांदी की कुल्हाड़ियां भी इनाम में दे दीं। रामू खुशी खुशी घर लौट आया। इस कहानी से हमें सीख मिलती है कि ईमानदारी का फल हमेशा मीठा होता है।',
      ].join('\n'),
    },
    {
      id: 's-kauwa',
      lang: 'hi',
      title: 'प्यासा कौआ और मेहनत का फल',
      difficulty: 'normal',
      text: [
        'गर्मी के दिन थे। सूरज आग बरसा रहा था और तालाब सूख चुके थे। एक कौआ बहुत देर से पानी की तलाश में उड़ रहा था। उसका गला सूख गया था और पंख थकने लगे थे। तभी उसे एक बगीचे में मिट्टी का एक घड़ा दिखाई दिया।',
        'कौआ तुरंत घड़े के पास पहुंचा, पर उसमें पानी बहुत नीचे था। उसकी चोंच पानी तक नहीं पहुंच पा रही थी। उसने घड़े को गिराने की कोशिश की, पर घड़ा भारी था। कोई और पक्षी होता तो शायद निराश होकर उड़ जाता।',
        'कौए ने हिम्मत नहीं हारी। उसने चारों ओर देखा और पास में पड़े छोटे छोटे कंकड़ उसकी नज़र में आए। उसके मन में एक उपाय आया। वह एक एक कंकड़ उठाकर घड़े में डालने लगा। हर कंकड़ के साथ पानी थोड़ा ऊपर आ जाता।',
        'काम धीमा और थकाने वाला था, पर कौआ लगा रहा। बहुत से कंकड़ डालने के बाद आखिरकार पानी घड़े के मुंह तक आ गया। कौए ने जी भरकर पानी पिया और प्रसन्न होकर आकाश में उड़ गया।',
        'टाइपिंग सीखना भी कुछ ऐसा ही है। हर दिन का थोड़ा अभ्यास एक कंकड़ की तरह है। शुरू में गति बहुत धीमी लगती है, पर रोज का अभ्यास धीरे धीरे गति को ऊपर ले आता है। जो हार नहीं मानता, उसे मेहनत का फल ज़रूर मिलता है।',
      ].join('\n'),
    },
  ];

  /**
   * Split a long text into parts of about `size` characters, at paragraph or sentence ends.
   * Paragraph breaks inside a part are kept as "\n".
   */
  function splitParts(text, size = 700) {
    const paras = String(text).split('\n').map((p) => p.trim()).filter(Boolean);
    const pieces = []; // [text, endsParagraph]
    for (const p of paras) {
      if (p.length <= size * 1.3) {
        pieces.push([p, true]);
        continue;
      }
      const sentences = p.match(/[^.!?।]+[.!?।]+["')\]]*\s*|[^.!?।]+$/g) || [p];
      let cur = '';
      for (const s of sentences) {
        if (cur && cur.length + s.length > size) {
          pieces.push([cur.trim(), false]);
          cur = '';
        }
        cur += s;
      }
      if (cur.trim()) pieces.push([cur.trim(), true]);
    }
    const parts = [];
    let cur = '';
    let sep = '';
    for (const [piece, endsPara] of pieces) {
      if (cur && cur.length + piece.length > size) {
        parts.push(cur);
        cur = '';
        sep = '';
      }
      cur += sep + piece;
      sep = endsPara ? '\n' : ' ';
    }
    if (cur) parts.push(cur);
    return parts;
  }

  return { QUOTES, STORIES, splitParts };
});
