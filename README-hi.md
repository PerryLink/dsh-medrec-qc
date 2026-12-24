# dsh-medrec-qc

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-alpha.1 <0.5.0-0` · Node `>=24.9.0 <25` · ऑफ़लाइन स्थानीय केवल-पठन प्लगइन
<!-- automd:compat -->

<!-- automd:npm-downloads -->
> npm कुल डाउनलोड: **6,697** (2026-10-07 से 2026-12-21, [आधिकारिक API](https://api.npmjs.org/downloads/point/2026-10-07:2026-12-21/dsh-medrec-qc); npm आधिकारिक गणना, CI/मिरर/बॉट सहित)
<!-- /automd:npm-downloads -->

## अवलोकन

`dsh-medrec-qc` अस्पताल के मेडिकल-रिकॉर्ड विभागों और गुणवत्ता-नियंत्रण टीमों के लिए एक ऑफ़लाइन, स्थानीय केवल-पठन DeepSeek Harness (DSH) प्लगइन है। यह JSON या YAML इनपेशेंट मेडिकल-रिकॉर्ड फ्रंट-पेज एक्सपोर्ट (प्रति डिस्चार्ज केस एक पंक्ति, चीनी व अंग्रेजी हेडर सामान्यीकरण के साथ) पढ़ता है और आवश्यक फ़ील्ड, मिनट-सटीक प्रवेश/डिस्चार्ज टाइमस्टैम्प, ठहराव अवधि अंकगणित, मुख्य निदान/प्रक्रिया जोड़ी व कोड प्रारूप, त्रि-स्तरीय चिकित्सक हस्ताक्षर, डिस्चार्ज निपटान कोड, आयु व नवजात वजन प्रारूप और लिंग-निदान समीक्षा संकेतों के लिए `rules/medrec-qc.yaml` (`2026.1`) के `MR-001` से `MR-015` नियमों का मूल्यांकन करता है।

![dsh-medrec-qc tool card screenshot](docs/assets/dsh-medrec-qc-tool-card-2026-12-14.png)

## त्वरित आरंभ

1. DSH में प्लगइन इंस्टॉल और सक्षम करें:

```bash
dsh plugin --profile <name> add dsh-medrec-qc
```

2. चैट में बंडल किया गया क्विकस्टार्ट नमूना (`samples/quickstart/input/MR-001-unsafe.yaml`) चलाएँ:

```text
Run this check with the bundled sample and tell me how many issues were found and their severity levels.
```

3. रिपॉज़िटरी डायरेक्टरी से ऑफ़लाइन अपेक्षित आउटपुट पुनरुत्पादित करने के लिए:

```bash
pnpm run build && node samples/quickstart/run.mjs
```

अपेक्षित सारांश: `medrec_qc: 1 issue(s) — error 1, warn 0, info 0`, `skipped: 2` (पूर्ण आउटपुट `samples/quickstart/expected/result.json` में)।

![Quickstart screenshot](docs/assets/quickstart.png)

## मुख्य क्षमताएँ

- **फ्रंट-पेज गुणवत्ता आयामों पर 15 नियम (`MR-001`–`MR-015`)**: 10 शब्दशः-उद्धृत `error` नियम (`-` प्लेसहोल्डर अनुमति वाले आवश्यक फ़ील्ड, मिनट-सटीक टाइमस्टैम्प, ठहराव पुनर्गणना, निदान/प्रक्रिया जोड़ी और ICD-10 / ICD-9-CM-3 प्रारूप, त्रि-स्तरीय चिकित्सक हस्ताक्षर, डिस्चार्ज कोड), 4 `warn` नियम (आयु/माह भिन्न, नवजात वजन की 10 g सटीकता, द्वितीयक निदान गणना संकेत, लिंग-निदान समीक्षा संकेत) और 1 `info` नियम (मृत्यु डिस्चार्ज टाइमस्टैम्प संरेखण)।
- **चीनी और अंग्रेजी हेडर मैपिंग**: साझा शब्दकोश से राष्ट्रीय मूल्यांकन, स्वास्थ्य-सांख्यिकी और स्थानीय अस्पताल निर्यात हेडर (जैसे `MEDICAL_RECORD_NO`, `ADMISSION_TIME`, `MAIN_DIAGNOSIS_CODE`) मैप करता है और अनमैप्ड कॉलम को `warnings` व `unknownColumns` में दिखाता है।
- **साक्ष्य-गेट वाली गंभीरता सीमाएँ**: केवल शब्दशः खंड अंशों द्वारा समर्थित नियम ही `error` उत्सर्जित कर सकते हैं; `derived-from-principle` `warn` तक और `institutional-configuration` `info` तक सीमित है।
- **पारदर्शी `skipped` रिपोर्टिंग**: गायब कॉलम, बिना सर्जरी वाले बैच या बिना मृत्यु मामलों वाले बैच कारण सहित स्पष्ट रूप से `skipped` में दर्ज होते हैं।
- **स्थानीय और पुनरुत्पादनीय**: शून्य नेटवर्क कॉल, शून्य मॉडल कॉल और शून्य डिस्क लेखन; `rulesetVersion`, `markdown` और `reportJson` लौटाता है।

## कार्यप्रणाली

![dsh-medrec-qc workflow diagram](docs/assets/dsh-medrec-qc-flow-v5-light.svg)

प्लगइन एकल टूल `medrec_qc` पंजीकृत करता है। निर्यातित डेटा `parseMaterial()` द्वारा 21 मानक कुंजियों में सामान्यीकृत होता है, `runCheck()` द्वारा `rules/medrec-qc.yaml` के सभी 15 नियमों से मूल्यांकित होता है (अप्रयोज्य जाँचें `skipped[]` में जाती हैं), और `buildView()` द्वारा `markdown` व `reportJson` में प्रस्तुत होता है।

## कमांड, टूल और UI

| टूल | उद्देश्य | प्रमुख पैरामीटर |
|---|---|---|
| `medrec_qc` | इनपेशेंट फ्रंट-पेज एक्सपोर्ट पर `MR-001`–`MR-015` औपचारिक और अंकगणितीय जाँच चलाएँ | `file`, `material` |

सभी कॉन्फ़िगरेशन कुंजियों, 15-नियम तालिका, पैरामीटर और उद्धृत मानकों के लिए [docs/configuration.md](docs/configuration.md) देखें। प्लगइन कस्टम UI पैनल या स्लैश कमांड जोड़े बिना मानक DSH टूल कार्ड के माध्यम से रेंडर होता है।

## कॉन्फ़िगरेशन

सभी 5 प्लगइन कॉन्फ़िगरेशन कुंजियाँ (`rulesFile`, `disabledRules`, `onlyRules`, `skipNotes`, `timeoutMs`) `cordis.yml` / प्रोफ़ाइल पैच में कॉन्फ़िगर की जा सकती हैं। नियम-स्तरीय पैरामीटर (`MR-001` आवश्यक फ़ील्ड, `MR-011` आयु पैटर्न, `MR-013` द्वितीयक निदान सीमा, `MR-014` लिंग-निदान शब्दावली) `rules/medrec-qc.yaml` में रखे जाते हैं। पूर्ण विवरण [docs/configuration.md](docs/configuration.md) में हैं।

## सुरक्षा सीमाएँ, अनुमतियाँ और ज्ञात सीमाएँ

- **अनुमतियाँ**: केवल उपयोगकर्ता-निर्दिष्ट स्थानीय फ़ाइलें पढ़ता है (`writes: []`, `network: false`, `external: []`)। कोई नेटवर्क अनुरोध, टेलीमेट्री या डिस्क लेखन नहीं (देखें [PRIVACY.md](PRIVACY.md))।
- **नैदानिक और विनियामक सीमा**: केवल शाब्दिक व अंकगणितीय विसंगतियाँ दिखाता है; नैदानिक सटीकता का निर्णय, अनुपालन फ़ैसला या रिपोर्टिंग अवरोध नहीं करता। `MR-014` केवल `warn`-स्तरीय समीक्षा संकेत है।
- **उद्धरण स्रोत**: NHC नोटिस `国卫办医发〔2016〕24号`, MOH नोटिस `卫医政发〔2011〕84号` और NHSA घोषणा बैच 21 पर आधारित; `MR-001` के अनुलग्नक 1 फ़ुटनोट के सत्यापन लॉग `rules/evidence/` में संग्रहीत हैं।
- **स्पष्ट दायरा विभाजन**: केवल इनपेशेंट फ्रंट-पेज एक्सपोर्ट कवर करता है; नर्सिंग रिकॉर्ड के लिए [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) और ICD कोडिंग नियमों के लिए [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) का उपयोग करें।

## संगतता

- **DeepSeek Harness**: `>=0.4.0-alpha.1 <0.5.0-0`
- **Node.js**: `>=24.9.0 <25`
- **पैकेज प्रबंधक**: `pnpm@11.7.0`
- **रनटाइम**: Windows, macOS और Linux पर पूर्णतः ऑफ़लाइन स्थानीय निष्पादन

## एक्सटेंशन और उन्नत उपयोग

- **अस्पताल-विशिष्ट आवश्यक फ़ील्ड जोड़ें**: `rules/medrec-qc.yaml` कॉपी करें, `MR-001` की `fields` सूची बढ़ाएँ और `rulesFile` के माध्यम से लोड करें।
- **विभाग-विशिष्ट नियम सेट**: वयस्क वार्ड के लिए `MR-012` बंद करने हेतु `disabledRules`, या प्राथमिकता जाँच हेतु `onlyRules` का उपयोग करें।
- **संयुक्त मेडिकल-रिकॉर्ड QC**: बिना किसी संघर्ष के एक ही प्रोफ़ाइल में [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) और [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) के साथ इंस्टॉल करें।

## अक्सर पूछे जाने वाले प्रश्न

**प्र: क्या किसी आवश्यक फ़ील्ड में एकल `-` `MR-001` को ट्रिगर करेगा?**
उ: नहीं। `国卫办医发〔2016〕24号` के अनुलग्नक 1 के अनुसार, स्वतंत्र `-` `MR-001` के लिए स्वीकृत "लागू नहीं" चिह्न है, हालाँकि `MR-009` के अंतर्गत यह अभी भी गायब हस्ताक्षर माना जाता है।

**प्र: यदि किसी बैच में शल्य चिकित्सा प्रक्रियाएँ न हों, तो क्या प्रक्रिया नियम चुपचाप पास हो जाते हैं?**
उ: नहीं। `MR-007` स्पष्ट रूप से खुद को `skipped` में दर्ज करता है कि कोई सर्जिकल या प्रक्रिया रिकॉर्ड मौजूद नहीं था।

**प्र: क्या शून्य समस्याएँ पूर्ण अनुपालन की गारंटी देती हैं?**
उ: नहीं। इसका अर्थ केवल इतना है कि निष्पादित नियमों को कोई शाब्दिक विसंगति नहीं मिली; हमेशा `skipped` और `warnings` (जैसे अनमैप्ड कॉलम) भी देखें।

## पारिस्थितिकी तंत्र और इंटरऑपरेबिलिटी

`dsh-medrec-qc` PerryLink DeepSeek Harness प्लगइन परिवार (99 Apache-2.0 प्लगइन) का हिस्सा है और इनपेशेंट दस्तावेज़ीकरण QC के लिए [dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check) व [dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check) के साथ जुड़ता है। पूर्ण कैटलॉग [docs/family.md](docs/family.md) में देखें।

## विकास और लाइसेंस

```bash
pnpm install
pnpm run build
pnpm run check
```

`pnpm run check` `typecheck`, `test`, `check:citations`, `check:readmes`, `verify:self-contained` और `check:lockfile` चलाता है। अधिक विवरण के लिए [TROUBLESHOOTING.md](TROUBLESHOOTING.md), [CHANGELOG.md](CHANGELOG.md) और [SECURITY.md](SECURITY.md) देखें। [Apache-2.0](LICENSE) के तहत लाइसेंस प्राप्त।

<!-- automd:footer -->
© PerryLink · [Apache-2.0](LICENSE)
<!-- automd:footer -->
