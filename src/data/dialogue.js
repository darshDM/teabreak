// Colleague rants about the boss (Hinglish). Each line has a pre-recorded clip in data/voices.js.

// ---------- colleagues' rants ----------
const TALK = {
  Rohit: [
    {
      o: [
        "Bhai, Khanna sir ne phir 7 baje 'quick sync' rakha hai.",
        'Quick bolke 50 minute kheenchega, dekh lena.',
      ],
      c: [
        [
          'Kal bhi toh tha!',
          "Haan, aur end mein bolega 'let's take this offline'. Offline toh main ghar jaake hona chahta hoon.",
        ],
        [
          'Main mute karke dinner karunga.',
          'Smart. Bas camera mat on karna. Last time Sharma paneer khaate pakda gaya tha.',
        ],
      ],
    },
    {
      o: ['Usko har ticket ASAP chahiye.', 'Sab kuch ASAP hai, toh priority kis cheez ki hai?'],
      c: [
        ['Priority: uska mood.', 'Sahi pakde. Monday ko mood kharab, toh poora sprint kharab.'],
        [
          'Bol de sab P0 hai.',
          "Bola tha. Bolta hai 'good point, retro mein discuss karte hain'. Retro kabhi hota hi nahi.",
        ],
      ],
    },
    {
      o: [
        'Leave maangi thi do mahine pehle, cousin ki shaadi hai.',
        "Ab bolta hai 'release hai, thoda adjust kar lo'.",
      ],
      c: [
        [
          'Release toh har hafte hai.',
          'Exactly. Cousin ek hi baar shaadi karega, release har Friday hota hai.',
        ],
        ['Shaadi standup pe live dikha de.', "Haha, phir bolega 'background noise hai, please mute'."],
      ],
    },
  ],
  Sneha: [
    {
      o: [
        "Appraisal aaya. 'Meets expectations'.",
        'Expectations bhi unhone hi set kiye, Friday 6 baje, bina bataye.',
      ],
      c: [
        ['Hike kitna mila?', '4 percent. Society ka maintenance usse zyada badha hai.'],
        [
          "Tu toh 'exceeds' deserve karti thi.",
          "Bola 'next cycle pakka'. Ye next cycle teen saal se chal raha hai.",
        ],
      ],
    },
    {
      o: [
        'Townhall mein mera fix apne naam se present kar diya.',
        "'Team effort' bola. Team mein sirf main thi, raat 2 baje.",
      ],
      c: [
        ['Slide pe naam daal dena tha.', "Daala tha. Usne 'cleaned up the deck' karke hata diya."],
        ['Skip-level ko mail kar de.', 'Soch rahi hoon. Par skip-level uska golf buddy hai, toh...'],
      ],
    },
    {
      o: ["Bolta hai 'we are a family'.", 'Family mein koi Saturday raat 9 baje deploy karwata hai kya?'],
      c: [
        ['Haan, toxic family.', "Diwali pe bhi 'quick call' rakhega, likh ke le le."],
        [
          'Family hai toh bonus bhi family wala do.',
          "Bonus ki baat karo toh 'market tough hai'. Unki nayi SUV dekhi parking mein?",
        ],
      ],
    },
  ],
  Vikram: [
    {
      o: [
        "Khanna sir ne standup ko 'quick 15 mins' bola tha.",
        'Aaj 55 minute chala. Meri chai thandi ho gayi.',
      ],
      c: [
        ['Woh standup nahi, sit-down tha.', 'Aur aadha time uski Manali trip ki photos dikhane mein gaya.'],
        [
          "Kal se main 'network issue' bolunga.",
          "Teen baar kiya. Ab bolta hai 'Vikram, aapka wifi upgrade karwa dete hain'.",
        ],
      ],
    },
    {
      o: [
        'Estimate 2 points tha. Har standup mein scope badh raha hai.',
        'Ab 2 points mein login, payments aur dark mode chahiye.',
      ],
      c: [
        ['Dark mode toh uske mood ka hai.', 'Haha. Aur deadline wahi, Thursday.'],
        [
          'Bol de 13 points.',
          "Bola. Bolta hai 'itna complex kaise? Main toh 2 ghante mein kar deta.' Toh kar le na bhai.",
        ],
      ],
    },
  ],
  Pooja: [
    {
      o: ["Sir ne raat 11 baje message kiya: 'Hi'.", "Bas 'Hi'. Ab neend kaise aayegi?"],
      c: [
        ['Reply mat kar, subah dekh.', "Subah dekha toh 'nvm, done'. Raat bhar dimaag kharab kiya."],
        ['Kya chahiye tha?', 'Ek Excel ka column. Jo usne khud delete kiya tha.'],
      ],
    },
    {
      o: ["Mera 'quick review' 3 din se pending hai unke paas.", 'Aur release slip ka blame mujh pe.'],
      c: [
        ['Classic Khanna.', "Retro mein bolega 'communication gap'. Gap toh hai, unke aur kaam ke beech."],
        ['Public channel pe reminder bhej.', 'Bheja. Thumbs up react kiya, review phir bhi nahi kiya.'],
      ],
    },
  ],
};

// ---------- particles (smoke + steam) ----------

export { TALK };
