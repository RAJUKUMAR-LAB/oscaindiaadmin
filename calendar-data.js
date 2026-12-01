/**
 * OSCA INDIA STUDIO — 365-Day Hindi Content & Hashtags Auto-Generator
 */
(function (global) {
  'use strict';

  const MONTHS_EN = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];

  const MONTHS_SHORT = [
    'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
    'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
  ];

  const MONTHS_HI = [
    'जनवरी', 'फ़रवरी', 'मार्च', 'अप्रैल', 'मई', 'जून',
    'जुलाई', 'अगस्त', 'सितंबर', 'अक्टूबर', 'नवंबर', 'दिसंबर'
  ];

  const FALLBACK_DATA = {
    specialDates: {
      '11-26': {
        titleHi: 'भारतीय संविधान दिवस',
        hi: 'हम भारत के लोग... 🇮🇳📘\nलोकतंत्र, न्याय, स्वतंत्रता, समता और बंधुत्व के महाग्रंथ \'भारतीय संविधान दिवस\' (26 नवंबर) की समस्त देशवासियों को हार्दिक शुभकामनाएं!\n\n#संविधान_दिवस #SamvidhanDiwas #ConstitutionDay #26November #OscaIndia'
      },
      '11-27': {
        titleHi: 'सुप्रभात एवं शुभ संकल्प दिवस',
        hi: 'शुभ दिन की हार्दिक शुभकामनाएं! ✨🙏\n"सकारात्मक सोच और निरंतर प्रयास ही बड़ी सफलता की नींव रखते हैं।"\nआइए आज के दिन को नई ऊर्जा, ईमानदारी और प्रगति के साथ सार्थक बनाएं। आपका दिन मंगलमय हो!\n\n#सुप्रभात #शुभदिन #प्रेरणा #सकारात्मक_सोच #OscaIndia #IndiaStudio #DailyPoster'
      }
    },
    monthlyThemes: {},
    dailySuvicharPool: [
      {
        hi: 'सुप्रभात! 🌅\n"जहाँ प्रयास सच्चा हो और नीयत साफ हो, वहाँ सफलता स्वयं रास्ता बनाती है।"\nआपका आज का दिन मंगलमय, शुभ और ऊर्जावान हो!'
      }
    ],
    festivalPresets: []
  };

  let dataset = FALLBACK_DATA;

  async function init() {
    try {
      const res = await fetch('./festivals-365.json');
      if (res.ok) {
        dataset = await res.json();
      }
    } catch (_err) {
      // Safe fallback already set
    }
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getDateKey(month, day) {
    return `${pad2(month)}-${pad2(day)}`;
  }

  function getMonthName(month, format = 'en') {
    const idx = Math.max(0, Math.min(11, Number(month) - 1));
    if (format === 'short') return MONTHS_SHORT[idx];
    if (format === 'hi') return MONTHS_HI[idx];
    return MONTHS_EN[idx];
  }

  function parseMonthToken(token) {
    if (!token) return null;
    const clean = String(token).trim().toLowerCase();
    const byFull = MONTHS_EN.findIndex((m) => m.toLowerCase() === clean);
    if (byFull !== -1) return byFull + 1;
    const byShort = MONTHS_SHORT.findIndex((m) => m.toLowerCase() === clean);
    if (byShort !== -1) return byShort + 1;
    const num = Number(clean);
    if (Number.isInteger(num) && num >= 1 && num <= 12) return num;
    return null;
  }

  function getContentForDate(month, day) {
    const key = getDateKey(month, day);
    const special = dataset.specialDates && dataset.specialDates[key];

    if (special) {
      return {
        badgeTitle: special.titleHi || `${day} ${getMonthName(month, 'hi')}`,
        text: special.hi
      };
    }

    const pool = dataset.dailySuvicharPool && dataset.dailySuvicharPool.length
      ? dataset.dailySuvicharPool
      : FALLBACK_DATA.dailySuvicharPool;
    const idx = (Number(month) * 31 + Number(day)) % pool.length;
    const entry = pool[idx];

    const monthHi = getMonthName(month, 'hi');
    const monthEn = getMonthName(month, 'en');
    const theme = dataset.monthlyThemes && dataset.monthlyThemes[String(month)];
    const seasonTag = theme ? theme.seasonTag : `#${monthEn} #OscaIndia`;

    return {
      badgeTitle: `${day} ${monthHi} • दैनिक विशेष`,
      text: `📅 ${day} ${monthHi} — दैनिक शुभ संदेश\n\n${entry.hi}\n\n#सुप्रभात #शुभदिन #${monthHi} ${seasonTag} #OscaIndiaStudio #DailyPoster`
    };
  }

  function getPresets() {
    return dataset.festivalPresets || [];
  }

  function getPresetById(id) {
    return (dataset.festivalPresets || []).find((p) => p.id === id) || null;
  }

  global.OSCA = global.OSCA || {};
  global.OSCA.calendar = {
    MONTHS_EN,
    MONTHS_SHORT,
    MONTHS_HI,
    init,
    getDateKey,
    getMonthName,
    parseMonthToken,
    getContentForDate,
    getPresets,
    getPresetById
  };
})(window);
