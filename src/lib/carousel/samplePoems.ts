export interface SamplePoem {
  id: string;
  language: string;
  scriptLabel: string;
  title: string;
  author: string;
  content: string;
}

export const SAMPLE_POEMS: readonly SamplePoem[] = [
  {
    id: 'sample-en-october',
    language: 'English',
    scriptLabel: 'Latin',
    title: 'October Glass',
    author: 'Elena Vance',
    content: `The rain leaves silver punctuation on the windowpane,
as though the evening tries to edit what we left unsaid.

A cup of amber tea goes cold beside an open page.
The clock measures the distance between your departure and the dark.

We thought that silence was an absence,
until we heard it fill every empty corner of the hall.

If you return before the morning,
look for the lamp burning behind the curtain.
It was never meant for the dark.`,
  },
  {
    id: 'sample-hi-lahron',
    language: 'हिन्दी (Hindi)',
    scriptLabel: 'Devanagari',
    title: 'लहरों से डर कर नौका पार नहीं होती',
    author: 'हरिवंश राय बच्चन',
    content: `लहरों से डर कर नौका पार नहीं होती,
कोशिश करने वालों की कभी हार नहीं होती।

नन्हीं चींटी जब दाना लेकर चलती है,
चढ़ती दीवारों पर, सौ बार फिसलती है।
मन का विश्वास रगों में साहस भरता है,
चढ़कर गिरना, गिरकर चढ़ना न अखरता है।

आख़िर उसकी मेहनत बेकार नहीं होती,
कोशिश करने वालों की कभी हार नहीं होती।

डुबकियां सिंधु में गोताखोर लगाता है,
जा जा कर खाली हाथ लौट कर आता है।
मिलते नहीं सहज ही मोती गहरे पानी में,
बढ़ता दूना उत्साह इसी हैरानी में।

मुट्ठी उसकी खाली हर बार नहीं होती,
कोशिश करने वालों की कभी हार नहीं होती।`,
  },
  {
    id: 'sample-te-maroprapancham',
    language: 'తెలుగు (Telugu)',
    scriptLabel: 'Telugu',
    title: 'మరో ప్రపంచం',
    author: 'శ్రీశ్రీ (Sri Sri)',
    content: `మరో ప్రపంచం, మరో ప్రపంచం
మరో ప్రపంచం పిలిచింది!
పదండి ముందుకు, పదండి త్రోసుకు!
పోదాం, పోదాం పైపైకి!

కదం తొక్కుతూ, పదం పాడుతూ,
హృదంతరాళం గర్జిస్తూ —
పదండి ముందుకు!
పదండి త్రోసుకు!

దారులన్నీ కంటకమైనా,
దారిద్య్రమే ఎదురొచ్చినా,
పదండి పోదాం జైత్రయాత్రగా!
మరో ప్రపంచపు ఉషోదయంలోకి!`,
  },
  {
    id: 'sample-ta-nandalala',
    language: 'தமிழ் (Tamil)',
    scriptLabel: 'Tamil',
    title: 'காக்கைச் சிறகினிலே நந்தலாலா',
    author: 'மகாகவி பாரதியார் (Bharathiyar)',
    content: `காக்கைச் சிறகினிலே நந்தலாலா — நின்றன்
கரியநிறந் தோன்றுதையே நந்தலாலா!

பார்க்கும் மரங்களெல்லாம் நந்தலாలా — நின்றன்
பச்சை நிறந்தோன்றுதையே நந்தலாலா!

கேட்கும் ஒலியிலெல்லாம் நந்தலாలా — நின்றன்
கீதம் இசைக்குதடா நந்தலாలా!

தீக்குள் விரலை வைத்தால் நந்தலாలా — நின்னைத்
தீண்டுமின்பம் தோன்றுதடா நந்தலாலா!`,
  },
  {
    id: 'sample-ml-veena-poovu',
    language: 'മലയാളം (Malayalam)',
    scriptLabel: 'Malayalam',
    title: 'വീണപൂവ് (Veena Poovu)',
    author: 'കുമാരനാശാൻ (Kumaran Asan)',
    content: `ഹാ! പുഷ്പമേ, അധികതുംഗപദത്തിലെത്ര
ശോഭിച്ചിരുന്നിതൊരു രാജ്ഞികണക്കയേ നീ!
ശ്രീഭൂവിലസ്ഥിര–അസംശയ–മിന്നു നിന്റെ–
യാഭൂതിയെങ്ങു പുനരെങ്ങു കിടപ്പിതോർക്കിൽ?

ലാളിച്ചു പെറ്റ ലതയൻപൊടു ശൈശവത്തിൽ,
പാലിച്ചു പല്ലവപുടങ്ങളിൽ വെച്ചു നിന്നെ;
താലോലമാട്ടി ചെറുതെന്നലുമൊത്തു വന്നു,
നീലോല്പലാക്ഷി, കളിയാടി വളർന്നു നിത്യം.

പാലൊത്ത വെണ്മയിൽ വിരിഞ്ഞു വിളങ്ങി നിന്നാൽ,
പൂവല്ലിയിൽ സുരഭിയാം ചിരി തൂകി നിന്നാൽ;
എങ്ങോ മറഞ്ഞുപോയ് ആ മഞ്ജുളകാലമോർക്കെ,
മണ്ണിൽ പതിച്ചു മഹിയിൽ മൃതിപൂകിയല്ലോ!`,
  },
];
