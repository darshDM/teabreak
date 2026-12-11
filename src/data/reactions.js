// Reaction lines by role, with male/female clips.

// ---------- spatial audio: reaction voices, office + street ambience ----------
const RX = {
  office: {
    o0: {
      t: 'HR ko bolunga!',
      m: 'voice/r/o0_m.mp3',
      f: 'voice/r/o0_f.mp3',
    },
    o1: {
      t: 'Security!!',
      m: 'voice/r/o1_m.mp3',
      f: 'voice/r/o1_f.mp3',
    },
    o2: {
      t: 'Pagal hai kya?!',
      m: 'voice/r/o2_m.mp3',
      f: 'voice/r/o2_f.mp3',
    },
    o3: {
      t: 'Bhai, maine kya kiya?',
      m: 'voice/r/o3_m.mp3',
      f: 'voice/r/o3_f.mp3',
    },
    o4: {
      t: 'Appraisal se pehle yeh?!',
      m: 'voice/r/o4_m.mp3',
      f: 'voice/r/o4_f.mp3',
    },
    o5: {
      t: 'Arre arre! Office hai yeh!',
      m: 'voice/r/o5_m.mp3',
      f: 'voice/r/o5_f.mp3',
    },
  },
  street: {
    s0: {
      t: 'Police bulaun kya?!',
      m: 'voice/r/s0_m.mp3',
      f: 'voice/r/s0_f.mp3',
    },
    s1: {
      t: 'Abe, dimaag kharab hai kya?',
      m: 'voice/r/s1_m.mp3',
      f: 'voice/r/s1_f.mp3',
    },
    s2: {
      t: 'Kya kar raha hai bhai?!',
      m: 'voice/r/s2_m.mp3',
      f: 'voice/r/s2_f.mp3',
    },
    s3: {
      t: 'Chal nikal yahan se!',
      m: 'voice/r/s3_m.mp3',
      f: 'voice/r/s3_f.mp3',
    },
    s4: {
      t: 'Arre! Maar kyun raha hai?',
      m: 'voice/r/s4_m.mp3',
      f: 'voice/r/s4_f.mp3',
    },
  },
  shop: {
    h0: {
      t: 'Dukaan pe aake maarega?!',
      m: 'voice/r/h0_m.mp3',
      f: 'voice/r/h0_f.mp3',
    },
    h1: {
      t: 'Mera maal toot jaayega!',
      m: 'voice/r/h1_m.mp3',
      f: 'voice/r/h1_f.mp3',
    },
    h2: {
      t: 'Arre saab, yeh kya?',
      m: 'voice/r/h2_m.mp3',
      f: 'voice/r/h2_f.mp3',
    },
  },
  guard: {
    g0: {
      t: 'Ruk! Main security hoon!',
      m: 'voice/r/g0_m.mp3',
    },
    g1: {
      t: 'Bahar nikal abhi!',
      m: 'voice/r/g1_m.mp3',
    },
  },
  cleaner: {
    c0: {
      t: 'Saab, main toh pocha laga raha tha!',
      m: 'voice/r/c0_m.mp3',
    },
    c1: {
      t: 'Saab, dhyaan se! Floor geela hai!',
      m: 'voice/r/c1_m.mp3',
    },
  },
  boss: {
    b0: {
      t: 'Arre! Quick sync baad mein!',
      m: 'voice/r/b0_m.mp3',
    },
    b1: {
      t: 'HR ko mail kar raha hoon!',
      m: 'voice/r/b1_m.mp3',
    },
    b2: {
      t: 'Yeh appraisal mein jayega!',
      m: 'voice/r/b2_m.mp3',
    },
    b3: {
      t: 'Ok ok, hike de dunga!',
      m: 'voice/r/b3_m.mp3',
    },
    b4: {
      t: 'Weekend call cancel! Cancel!',
      m: 'voice/r/b4_m.mp3',
    },
    b5: {
      t: 'Mera EOD report!',
      m: 'voice/r/b5_m.mp3',
    },
    b6: {
      t: 'Aao aao, baitho. Ek quick sync karte hain.',
      m: 'voice/r/b6_m.mp3',
    },
    b7: {
      t: 'MERI SHIRT! Appraisal mein dekhna!',
      m: 'voice/r/b7_m.mp3',
    },
    b8: {
      t: 'Office mein sutta?! Memo milega!',
      m: 'voice/r/b8_m.mp3',
    },
  },
  chai: {
    ch0: {
      t: 'Aaah! Garam chai!!',
      m: 'voice/r/ch0_m.mp3',
      f: 'voice/r/ch0_f.mp3',
    },
    ch1: {
      t: 'Meri shirt!!',
      m: 'voice/r/ch1_m.mp3',
      f: 'voice/r/ch1_f.mp3',
    },
    ch2: {
      t: 'Bhai, yeh kya tha?!',
      m: 'voice/r/ch2_m.mp3',
      f: 'voice/r/ch2_f.mp3',
    },
    ch3: {
      t: 'Laundry ka paisa tu dega?',
      m: 'voice/r/ch3_m.mp3',
      f: 'voice/r/ch3_f.mp3',
    },
    ch4: {
      t: 'Chai peene ke liye hoti hai!',
      m: 'voice/r/ch4_m.mp3',
      f: 'voice/r/ch4_f.mp3',
    },
  },
  cig: {
    cg0: {
      t: 'Oye! Jal gaya!',
      m: 'voice/r/cg0_m.mp3',
      f: 'voice/r/cg0_f.mp3',
    },
    cg1: {
      t: 'Sutta phenk ke maarega?!',
      m: 'voice/r/cg1_m.mp3',
      f: 'voice/r/cg1_f.mp3',
    },
    cg2: {
      t: 'Aag lagayega kya?',
      m: 'voice/r/cg2_m.mp3',
      f: 'voice/r/cg2_f.mp3',
    },
    cg3: {
      t: 'Ashtray hoon main?',
      m: 'voice/r/cg3_m.mp3',
      f: 'voice/r/cg3_f.mp3',
    },
  },
  tapri: {
    t0: {
      t: 'Bhai! Tapri pe yeh sab nahi.',
      m: 'voice/r/t0_m.mp3',
    },
  },
  pain: {
    p0: {
      t: 'Aah!',
      m: 'voice/r/p0_m.mp3',
      f: 'voice/r/p0_f.mp3',
    },
    p1: {
      t: 'Uff!',
      m: 'voice/r/p1_m.mp3',
      f: 'voice/r/p1_f.mp3',
    },
    p2: {
      t: 'Ouch!',
      m: 'voice/r/p2_m.mp3',
      f: 'voice/r/p2_f.mp3',
    },
  },
  down: {
    k0: {
      t: 'Aaah...',
      m: 'voice/r/k0_m.mp3',
      f: 'voice/r/k0_f.mp3',
    },
    k1: {
      t: 'Uhh...',
      m: 'voice/r/k1_m.mp3',
      f: 'voice/r/k1_f.mp3',
    },
  },
  me: {
    m0: {
      t: 'Ouch!',
      m: 'voice/r/m0_m.mp3',
    },
  },
  amb: {
    a0: {
      t: '',
      f: 'voice/r/a0_f.mp3',
    },
    a1: {
      t: '',
      m: 'voice/r/a1_m.mp3',
    },
    a2: {
      t: '',
      f: 'voice/r/a2_f.mp3',
    },
    a3: {
      t: '',
      m: 'voice/r/a3_m.mp3',
    },
    a4: {
      t: '',
      f: 'voice/r/a4_f.mp3',
    },
    a5: {
      t: '',
      m: 'voice/r/a5_m.mp3',
    },
    a6: {
      t: '',
      f: 'voice/r/a6_f.mp3',
    },
    a7: {
      t: '',
      m: 'voice/r/a7_m.mp3',
    },
    a8: {
      t: '',
      f: 'voice/r/a8_f.mp3',
    },
    a9: {
      t: '',
      m: 'voice/r/a9_m.mp3',
    },
    a10: {
      t: '',
      f: 'voice/r/a10_f.mp3',
    },
    a11: {
      t: '',
      m: 'voice/r/a11_m.mp3',
    },
    a12: {
      t: '',
      f: 'voice/r/a12_f.mp3',
    },
    a13: {
      t: '',
      m: 'voice/r/a13_m.mp3',
    },
    a14: {
      t: '',
      f: 'voice/r/a14_f.mp3',
    },
    a15: {
      t: '',
      m: 'voice/r/a15_m.mp3',
    },
    a16: {
      t: '',
      f: 'voice/r/a16_f.mp3',
    },
    a17: {
      t: '',
      m: 'voice/r/a17_m.mp3',
    },
  },
  vendor: {
    v0: {
      t: '',
      m: 'voice/r/v0_m.mp3',
    },
    v1: {
      t: '',
      m: 'voice/r/v1_m.mp3',
    },
    v2: {
      t: '',
      m: 'voice/r/v2_m.mp3',
    },
  },
};

export { RX };
