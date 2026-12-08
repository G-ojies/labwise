// The tests Labwise can check, with typical adult reference ranges.
//
// Ranges are common textbook adult values. Every lab sets its own, so the
// engine prefers the range printed on the user's report whenever it can read
// one, and says which range it used. Critical values are the usual
// "call the doctor now" thresholds from hospital lab panic-value lists.
//
// conv maps a normalised unit (see units.js) to a factor, or a function, that
// turns a value in that unit into the canonical unit. plausible is the span a
// real human result can take in the canonical unit; it is used to guess a
// missing unit and to catch misreads (a WBC of 6500 is cells/uL, not x10^9/L).

const f = (n) => (v) => v * n;

export const NUMERIC = [
  // ---- Full blood count -------------------------------------------------
  {
    id: "hb", name: "Haemoglobin", panel: "Full blood count", unit: "g/dl", show: "g/dL",
    aliases: ["haemoglobin", "hemoglobin", "hb", "hgb", "hb conc"],
    conv: { "g/l": f(0.1), "mmol/l": f(1.611) }, plausible: [2, 25],
    ranges: { m: [13, 17], f: [12, 15.5] }, critical: [7, 20],
    about: "the protein in red blood cells that carries oxygen round the body",
    low: "Low haemoglobin is called anaemia. Common causes in Nigeria include iron deficiency, malaria, heavy periods, worm infection and sickle cell disease. It can cause tiredness, weakness and breathlessness.",
    high: "High haemoglobin can come from dehydration, smoking, living at altitude or, less often, a bone marrow condition.",
  },
  {
    id: "pcv", name: "PCV (haematocrit)", panel: "Full blood count", unit: "%", show: "%",
    aliases: ["pcv", "packed cell volume", "haematocrit", "hematocrit", "hct"],
    conv: { "l/l": f(100) }, plausible: [8, 75],
    ranges: { m: [40, 52], f: [36, 46] }, critical: [21, 60],
    about: "the share of your blood made up of red cells. Nigerian labs often report PCV instead of haemoglobin; roughly, PCV is three times the haemoglobin",
    low: "A low PCV means fewer red cells than usual (anaemia), with the same common causes as low haemoglobin: iron deficiency, malaria, blood loss, worms or sickle cell disease.",
    high: "A high PCV usually means the blood is concentrated, for example from dehydration, or that the body is making extra red cells.",
  },
  {
    id: "wbc", name: "White blood cells (WBC)", panel: "Full blood count", unit: "e9/l", show: "x10^9/L",
    aliases: ["wbc", "white blood cell", "white blood cells", "white cell count", "total white cell count", "twbc", "total wbc", "leucocytes", "leukocytes", "wcc", "tlc"],
    conv: { "/ul": f(0.001) }, plausible: [0.1, 200],
    ranges: { any: [4.0, 11.0] }, critical: [2.0, 30],
    about: "the cells that fight infection",
    low: "A low white cell count can follow viral infections and some medicines. Many healthy people of African descent naturally run a little lower than textbook ranges, so a slightly low count is often normal for them.",
    high: "A high white cell count usually means the body is fighting an infection or inflammation. Steroid medicines and stress can also raise it.",
  },
  {
    id: "neut", name: "Neutrophils", panel: "Full blood count", unit: "%", show: "%",
    aliases: ["neutrophils", "neutrophil", "neut", "neutrophil %", "polymorphs", "poly", "gran", "granulocytes"],
    conv: {}, plausible: [0, 100],
    ranges: { any: [40, 75] }, critical: null,
    about: "the white cells that fight bacterial infection first",
    low: "A low neutrophil share can follow viral infections or some medicines. Benign ethnic neutropenia, a harmless lower count common in people of African descent, is also a frequent reason.",
    high: "A high neutrophil share often points to a bacterial infection or inflammation.",
  },
  {
    id: "lymph", name: "Lymphocytes", panel: "Full blood count", unit: "%", show: "%",
    aliases: ["lymphocytes", "lymphocyte", "lymph", "lymphs", "lymphocyte %"],
    conv: {}, plausible: [0, 100],
    ranges: { any: [20, 45] }, critical: null,
    about: "white cells that fight viruses and make antibodies",
    low: "A low lymphocyte share is often temporary during a bacterial infection or stress.",
    high: "A high lymphocyte share is common during or after viral infections.",
  },
  {
    id: "mono", name: "Monocytes", panel: "Full blood count", unit: "%", show: "%",
    aliases: ["monocytes", "monocyte", "mono", "monos"],
    conv: {}, plausible: [0, 100], ranges: { any: [2, 10] }, critical: null,
    about: "white cells that clean up germs and damaged cells",
    low: "A low monocyte share on its own rarely means much.",
    high: "A high monocyte share can be seen with long-running infections, including malaria and tuberculosis, and during recovery from an infection.",
  },
  {
    id: "eos", name: "Eosinophils", panel: "Full blood count", unit: "%", show: "%",
    aliases: ["eosinophils", "eosinophil", "eos", "eosin"],
    conv: {}, plausible: [0, 100], ranges: { any: [1, 6] }, critical: null,
    about: "white cells involved in allergies and fighting parasites",
    low: "A low eosinophil share on its own is usually not important.",
    high: "A high eosinophil share is common with worm infections and allergies such as asthma or eczema.",
  },
  {
    id: "baso", name: "Basophils", panel: "Full blood count", unit: "%", show: "%",
    aliases: ["basophils", "basophil", "baso"],
    conv: {}, plausible: [0, 100], ranges: { any: [0, 1] }, critical: null,
    about: "a rare type of white cell involved in allergic reactions",
    low: "A low basophil count is normal.",
    high: "A raised basophil share is uncommon and is usually followed up with a repeat count.",
  },
  {
    id: "plt", name: "Platelets", panel: "Full blood count", unit: "e9/l", show: "x10^9/L",
    aliases: ["platelets", "platelet", "platelet count", "plt", "plts", "thrombocytes"],
    conv: { "/ul": f(0.001) }, plausible: [1, 2500],
    ranges: { any: [150, 400] }, critical: [20, 1000],
    about: "the cell fragments that help blood clot",
    low: "Low platelets can follow malaria, viral infections such as dengue, some medicines, or problems in the bone marrow or spleen. Very low platelets raise the risk of bleeding.",
    high: "High platelets usually follow an infection, inflammation, bleeding or iron deficiency.",
  },
  {
    id: "rbc", name: "Red blood cells (RBC)", panel: "Full blood count", unit: "e12/l", show: "x10^12/L",
    aliases: ["rbc", "red blood cells", "red blood cell count", "red cell count", "erythrocytes", "rcc"],
    conv: {}, plausible: [0.5, 9],
    ranges: { m: [4.5, 5.9], f: [4.0, 5.2] }, critical: null,
    about: "the number of red cells in your blood",
    low: "A low red cell count is another sign of anaemia.",
    high: "A high red cell count can come from dehydration, smoking or a bone marrow condition. People who carry thalassaemia also often have a high count with small cells.",
  },
  {
    id: "mcv", name: "MCV (red cell size)", panel: "Full blood count", unit: "fl", show: "fL",
    aliases: ["mcv", "mean cell volume", "mean corpuscular volume"],
    conv: {}, plausible: [40, 150], ranges: { any: [80, 100] }, critical: null,
    about: "the average size of your red blood cells",
    low: "Small red cells usually point to iron deficiency, or to an inherited trait such as thalassaemia.",
    high: "Large red cells can come from low vitamin B12 or folate, alcohol, liver disease or some medicines.",
  },
  {
    id: "mch", name: "MCH", panel: "Full blood count", unit: "pg", show: "pg",
    aliases: ["mch", "mean cell haemoglobin", "mean corpuscular hemoglobin", "mean corpuscular haemoglobin"],
    conv: {}, plausible: [10, 50], ranges: { any: [27, 33] }, critical: null,
    about: "the average amount of haemoglobin inside each red cell",
    low: "A low MCH usually goes with small red cells and iron deficiency.",
    high: "A high MCH usually goes with large red cells.",
  },
  {
    id: "mchc", name: "MCHC", panel: "Full blood count", unit: "g/dl", show: "g/dL",
    aliases: ["mchc", "mean cell haemoglobin concentration", "mean corpuscular hemoglobin concentration"],
    conv: { "g/l": f(0.1) }, plausible: [20, 45], ranges: { any: [32, 36] }, critical: null,
    about: "how concentrated the haemoglobin is inside red cells",
    low: "A low MCHC is often seen with iron deficiency.",
    high: "A high MCHC is uncommon and is sometimes a sample handling issue; it can also be seen with spherocytosis.",
  },
  {
    id: "esr", name: "ESR", panel: "Inflammation", unit: "mm/h", show: "mm/hr",
    aliases: ["esr", "erythrocyte sedimentation rate", "sed rate"],
    conv: {}, plausible: [0, 160], ranges: { m: [0, 15], f: [0, 20] }, critical: null,
    about: "a general marker of inflammation in the body",
    low: "A low ESR is normal.",
    high: "A raised ESR means there is inflammation somewhere, from infection, injury, pregnancy, anaemia or a long-term condition. It does not say where.",
  },
  {
    id: "crp", name: "CRP", panel: "Inflammation", unit: "mg/l", show: "mg/L",
    aliases: ["crp", "c-reactive protein", "c reactive protein"],
    conv: { "mg/dl": f(10) }, plausible: [0, 500], ranges: { any: [0, 5] }, critical: null,
    about: "a protein the liver makes when there is inflammation or infection",
    low: "A low CRP is normal.",
    high: "A raised CRP means active inflammation or infection. Very high values are more typical of bacterial infection.",
  },

  // ---- Blood sugar ------------------------------------------------------
  {
    id: "fbs", name: "Fasting blood sugar", panel: "Blood sugar", unit: "mmol/l", show: "mmol/L",
    aliases: ["fbs", "fbg", "fasting blood sugar", "fasting blood glucose", "fasting glucose", "fasting plasma glucose", "fpg"],
    conv: { "mg/dl": f(1 / 18) }, plausible: [0.5, 50],
    ranges: { any: [3.9, 5.5] }, critical: [2.8, 22.2],
    bands: [[7.0, "in the diabetes range (7.0 mmol/L or more, if confirmed on a second test)"], [5.6, "in the prediabetes range (5.6 to 6.9 mmol/L)"]],
    about: "the sugar in your blood after not eating for at least 8 hours",
    low: "Low blood sugar can cause shakiness, sweating and confusion. It is more common in people on diabetes medicine.",
    high: "A high fasting sugar can mean prediabetes or diabetes. Diabetes is diagnosed only after a repeat test or an HbA1c, so one result is a reason to follow up, not a diagnosis.",
  },
  {
    id: "rbs", name: "Random blood sugar", panel: "Blood sugar", unit: "mmol/l", show: "mmol/L",
    aliases: ["rbs", "rbg", "random blood sugar", "random blood glucose", "random glucose", "blood glucose", "glucose", "blood sugar"],
    conv: { "mg/dl": f(1 / 18) }, plausible: [0.5, 50],
    ranges: { any: [3.9, 7.8] }, critical: [2.8, 22.2],
    bands: [[11.1, "high enough to suggest diabetes (11.1 mmol/L or more), which needs confirming"]],
    about: "the sugar in your blood at any time of day, whether or not you have eaten",
    low: "Low blood sugar can cause shakiness, sweating and confusion.",
    high: "A raised random sugar can follow a meal, but a high value is a reason to check fasting sugar or HbA1c for diabetes.",
  },
  {
    id: "hba1c", name: "HbA1c", panel: "Blood sugar", unit: "%", show: "%",
    aliases: ["hba1c", "a1c", "glycated haemoglobin", "glycated hemoglobin", "glycosylated haemoglobin", "haemoglobin a1c"],
    conv: { "mmol/mol": (v) => v / 10.929 + 2.15 }, plausible: [3, 20],
    ranges: { any: [4.0, 5.6] }, critical: null,
    bands: [[6.5, "in the diabetes range (6.5% or more)"], [5.7, "in the prediabetes range (5.7% to 6.4%)"]],
    about: "your average blood sugar over the last two to three months",
    low: "A low HbA1c is uncommon and can be affected by anaemia, blood loss or some haemoglobin variants.",
    high: "A raised HbA1c means blood sugar has been high on average for weeks. Note that sickle cell genotypes (SS, SC) and recent blood loss can make HbA1c unreliable.",
  },

  // ---- Kidney and electrolytes -----------------------------------------
  {
    id: "urea", name: "Urea", panel: "Kidney function", unit: "mmol/l", show: "mmol/L",
    aliases: ["urea", "serum urea", "blood urea", "plasma urea"],
    conv: { "mg/dl": f(0.1665) }, plausible: [0.5, 80],
    ranges: { any: [2.5, 7.8] }, critical: [null, 35.7],
    about: "a waste product the kidneys clear from the blood",
    low: "A low urea is usually not important; it can follow a low protein diet or pregnancy.",
    high: "A raised urea can mean dehydration, a high protein intake, bleeding in the gut, or that the kidneys are not clearing waste well.",
  },
  {
    id: "creat", name: "Creatinine", panel: "Kidney function", unit: "umol/l", show: "umol/L",
    aliases: ["creatinine", "creat", "serum creatinine", "cr", "plasma creatinine"],
    conv: { "mg/dl": f(88.4) }, plausible: [10, 2500],
    ranges: { m: [62, 115], f: [49, 90] }, critical: [null, 500],
    about: "a waste product from muscle that the kidneys clear; it is the main blood test of kidney function",
    low: "A low creatinine is usually from low muscle mass and is rarely a concern.",
    high: "A raised creatinine can mean the kidneys are not filtering well. Dehydration, very muscular builds and some supplements can also raise it, so doctors look at the trend.",
  },
  {
    id: "na", name: "Sodium", panel: "Electrolytes", unit: "mmol/l", show: "mmol/L",
    aliases: ["sodium", "na", "na+", "serum sodium"],
    conv: {}, plausible: [90, 200], ranges: { any: [135, 145] }, critical: [120, 160],
    about: "a salt that controls water balance and nerve signals",
    low: "Low sodium can come from vomiting, diarrhoea, some water pills, or drinking a lot of water. Very low sodium can cause confusion and seizures.",
    high: "High sodium usually means dehydration.",
  },
  {
    id: "k", name: "Potassium", panel: "Electrolytes", unit: "mmol/l", show: "mmol/L",
    aliases: ["potassium", "k", "k+", "serum potassium"],
    conv: {}, plausible: [1, 12], ranges: { any: [3.5, 5.1] }, critical: [2.8, 6.2],
    about: "a salt that keeps the heart beating in rhythm",
    low: "Low potassium can come from vomiting, diarrhoea or water pills and can cause weakness and heart rhythm problems.",
    high: "High potassium can come from kidney problems or some medicines. A very high value can upset heart rhythm. A sample that sat too long before testing can also read falsely high, so labs often repeat it.",
  },
  {
    id: "cl", name: "Chloride", panel: "Electrolytes", unit: "mmol/l", show: "mmol/L",
    aliases: ["chloride", "cl", "cl-", "serum chloride"],
    conv: {}, plausible: [60, 150], ranges: { any: [98, 107] }, critical: null,
    about: "a salt that works with sodium to keep fluids balanced",
    low: "Low chloride usually goes with vomiting or low sodium.",
    high: "High chloride usually goes with dehydration or some kidney problems.",
  },
  {
    id: "hco3", name: "Bicarbonate", panel: "Electrolytes", unit: "mmol/l", show: "mmol/L",
    aliases: ["bicarbonate", "hco3", "hco3-", "tco2", "total co2", "bicarb"],
    conv: {}, plausible: [3, 50], ranges: { any: [22, 29] }, critical: [10, 40],
    about: "a measure of the acid balance in your blood",
    low: "Low bicarbonate means the blood is more acidic than usual, for example from kidney problems, diarrhoea or uncontrolled diabetes.",
    high: "High bicarbonate is often from vomiting or water pills.",
  },
  {
    id: "uric", name: "Uric acid", panel: "Kidney function", unit: "umol/l", show: "umol/L",
    aliases: ["uric acid", "urate", "serum uric acid"],
    conv: { "mg/dl": f(59.48) }, plausible: [30, 1500],
    ranges: { m: [200, 430], f: [140, 360] }, critical: null,
    about: "a waste product from breaking down certain foods and cells",
    low: "Low uric acid is rarely a concern.",
    high: "High uric acid can lead to gout and kidney stones. Diet, alcohol, some water pills and kidney problems can raise it.",
  },

  // ---- Liver ------------------------------------------------------------
  {
    id: "alt", name: "ALT (SGPT)", panel: "Liver function", unit: "u/l", show: "U/L",
    aliases: ["alt", "sgpt", "alanine aminotransferase", "alanine transaminase", "alt/sgpt", "sgpt/alt"],
    conv: {}, plausible: [1, 10000], ranges: { m: [0, 41], f: [0, 33] }, critical: null,
    about: "an enzyme that leaks into the blood when liver cells are irritated or damaged",
    low: "A low ALT is normal.",
    high: "A raised ALT means the liver is irritated. Common causes include fatty liver, alcohol, hepatitis B or C, some herbal mixtures and medicines.",
  },
  {
    id: "ast", name: "AST (SGOT)", panel: "Liver function", unit: "u/l", show: "U/L",
    aliases: ["ast", "sgot", "aspartate aminotransferase", "aspartate transaminase", "ast/sgot", "sgot/ast"],
    conv: {}, plausible: [1, 10000], ranges: { m: [0, 40], f: [0, 32] }, critical: null,
    about: "an enzyme found in the liver, heart and muscles",
    low: "A low AST is normal.",
    high: "A raised AST can come from the liver, but also from hard exercise or muscle injury.",
  },
  {
    id: "alp", name: "ALP", panel: "Liver function", unit: "u/l", show: "U/L",
    aliases: ["alp", "alkaline phosphatase", "alk phos"],
    conv: {}, plausible: [5, 3000], ranges: { m: [40, 129], f: [35, 104] }, critical: null,
    about: "an enzyme from the liver's bile ducts and from bone",
    low: "A low ALP is uncommon and usually not a concern.",
    high: "A raised ALP can come from blocked bile flow, bone growth or bone disease. It is normally higher in teenagers and in pregnancy.",
  },
  {
    id: "tbil", name: "Total bilirubin", panel: "Liver function", unit: "umol/l", show: "umol/L",
    aliases: ["total bilirubin", "bilirubin total", "t. bilirubin", "tbil", "t bil", "bilirubin", "serum bilirubin"],
    conv: { "mg/dl": f(17.1) }, plausible: [0, 800], ranges: { any: [3.4, 20.5] }, critical: [null, 300],
    about: "a yellow pigment made when old red cells break down; the liver clears it",
    low: "A low bilirubin is normal.",
    high: "A raised bilirubin can cause yellow eyes (jaundice). Causes include liver problems, blocked bile flow, and red cells breaking down fast, as in malaria or sickle cell disease. Gilbert syndrome, a harmless inherited trait, also causes mild rises.",
  },
  {
    id: "dbil", name: "Direct bilirubin", panel: "Liver function", unit: "umol/l", show: "umol/L",
    aliases: ["direct bilirubin", "conjugated bilirubin", "d. bilirubin", "dbil", "d bil", "bilirubin direct"],
    conv: { "mg/dl": f(17.1) }, plausible: [0, 600], ranges: { any: [0, 5.1] }, critical: null,
    about: "the part of bilirubin the liver has already processed",
    low: "A low direct bilirubin is normal.",
    high: "A raised direct bilirubin points to the liver or the bile ducts rather than red cell breakdown.",
  },
  {
    id: "alb", name: "Albumin", panel: "Liver function", unit: "g/l", show: "g/L",
    aliases: ["albumin", "alb", "serum albumin"],
    conv: { "g/dl": f(10) }, plausible: [5, 70], ranges: { any: [35, 50] }, critical: null,
    about: "the main protein in blood, made by the liver",
    low: "Low albumin can come from poor nutrition, long-term liver disease, kidney disease that leaks protein, or a long illness.",
    high: "High albumin usually means dehydration.",
  },
  {
    id: "tp", name: "Total protein", panel: "Liver function", unit: "g/l", show: "g/L",
    aliases: ["total protein", "serum total protein", "tp", "t. protein"],
    conv: { "g/dl": f(10) }, plausible: [20, 130], ranges: { any: [60, 83] }, critical: null,
    about: "all the protein in your blood, mostly albumin and antibodies",
    low: "Low total protein can come from poor nutrition, liver disease or protein loss through the kidneys.",
    high: "High total protein can come from dehydration or long-running infection or inflammation.",
  },

  // ---- Lipids -----------------------------------------------------------
  {
    id: "chol", name: "Total cholesterol", panel: "Lipid profile", unit: "mmol/l", show: "mmol/L",
    aliases: ["total cholesterol", "cholesterol", "t. cholesterol", "tc", "chol"],
    conv: { "mg/dl": f(0.02586) }, plausible: [1, 20], ranges: { any: [0, 5.2] }, critical: null,
    about: "all the cholesterol in your blood",
    low: "A low cholesterol is generally fine.",
    high: "High cholesterol raises the long-term risk of heart attack and stroke. Diet, weight, exercise and family history all play a part.",
  },
  {
    id: "ldl", name: "LDL cholesterol", panel: "Lipid profile", unit: "mmol/l", show: "mmol/L",
    aliases: ["ldl", "ldl cholesterol", "ldl-c", "low density lipoprotein"],
    conv: { "mg/dl": f(0.02586) }, plausible: [0.2, 15], ranges: { any: [0, 3.4] }, critical: null,
    about: "the 'bad' cholesterol that can build up in artery walls",
    low: "A low LDL is good.",
    high: "A high LDL raises the long-term risk of heart disease and stroke.",
  },
  {
    id: "hdl", name: "HDL cholesterol", panel: "Lipid profile", unit: "mmol/l", show: "mmol/L",
    aliases: ["hdl", "hdl cholesterol", "hdl-c", "high density lipoprotein"],
    conv: { "mg/dl": f(0.02586) }, plausible: [0.1, 5],
    ranges: { m: [1.0, 3.0], f: [1.3, 3.0] }, critical: null,
    about: "the 'good' cholesterol that helps clear fat from arteries",
    low: "A low HDL raises heart risk a little. Exercise and stopping smoking can raise it.",
    high: "A high HDL is usually good.",
  },
  {
    id: "tg", name: "Triglycerides", panel: "Lipid profile", unit: "mmol/l", show: "mmol/L",
    aliases: ["triglycerides", "triglyceride", "tg", "trigs"],
    conv: { "mg/dl": f(0.01129) }, plausible: [0.1, 60], ranges: { any: [0, 1.7] }, critical: null,
    about: "the main fat carried in your blood",
    low: "Low triglycerides are fine.",
    high: "Raised triglycerides can follow a recent meal (the test should be fasting), sugary drinks, alcohol, excess weight or diabetes.",
  },

  // ---- Others -----------------------------------------------------------
  {
    id: "tsh", name: "TSH", panel: "Thyroid", unit: "miu/l", show: "mIU/L",
    aliases: ["tsh", "thyroid stimulating hormone", "thyrotropin"],
    conv: {}, plausible: [0, 200], ranges: { any: [0.4, 4.0] }, critical: null,
    about: "the brain's signal to the thyroid gland",
    low: "A low TSH often means the thyroid is overactive.",
    high: "A high TSH often means the thyroid is underactive.",
  },
  {
    id: "psa", name: "PSA", panel: "Prostate", unit: "ng/ml", show: "ng/mL",
    aliases: ["psa", "prostate specific antigen", "total psa"],
    conv: {}, plausible: [0, 5000], ranges: { any: [0, 4.0] }, critical: null,
    about: "a protein made by the prostate gland",
    low: "A low PSA is normal.",
    high: "A raised PSA can come from an enlarged prostate, infection, recent ejaculation or cycling, and sometimes prostate cancer. It needs a doctor's review, not panic.",
  },
];

// Tests whose result is a word or a grade rather than a number.
// grade() turns the printed result into { status, detail }.
export const QUALITATIVE = [
  {
    id: "mp", name: "Malaria parasite (MP)", panel: "Malaria",
    aliases: ["malaria parasite", "malaria parasites", "mp", "m.p", "m.p.", "blood film for mp", "bf for mp", "malaria", "malaria rdt", "mp test", "thick film", "blood film", "malaria smear"],
    about: "whether malaria parasites were seen in your blood",
  },
  {
    id: "widal", name: "Widal test", panel: "Typhoid",
    aliases: ["widal", "widal test", "s. typhi o", "s. typhi h", "salmonella typhi o", "salmonella typhi h", "typhi o", "typhi h", "s. paratyphi a", "s. paratyphi b", "paratyphi", "s typhi", "salmonella"],
    about: "antibodies against the germs that cause typhoid",
  },
  {
    id: "geno", name: "Genotype", panel: "Haemoglobin type",
    aliases: ["genotype", "hb genotype", "haemoglobin genotype", "hemoglobin genotype", "hb electrophoresis", "haemoglobin electrophoresis"],
    about: "which type of haemoglobin you inherited from your parents",
  },
  {
    id: "group", name: "Blood group", panel: "Blood group",
    aliases: ["blood group", "abo", "abo group", "rhesus", "rh", "blood group and rhesus", "abo/rh"],
    about: "your ABO blood group and rhesus type",
  },
  {
    id: "upt", name: "Pregnancy test", panel: "Pregnancy",
    aliases: ["pregnancy test", "upt", "urine pregnancy test", "beta hcg", "b-hcg", "hcg", "serum hcg"],
    about: "whether the pregnancy hormone hCG was found",
  },
  // Urinalysis dipstick
  { id: "u_pro", name: "Urine protein", panel: "Urinalysis", aliases: ["urine protein", "protein (urine)", "proteinuria", "protein", "albumin (urine)", "urine albumin"], about: "protein in the urine; healthy kidneys keep protein in the blood", pos: "Protein in urine can follow fever or hard exercise, but persistent protein can be an early sign of kidney damage, for example from high blood pressure or diabetes. In pregnancy it needs prompt review because of pre-eclampsia." },
  { id: "u_glu", name: "Urine glucose", panel: "Urinalysis", aliases: ["urine glucose", "glucose", "glucose (urine)", "urine sugar", "glycosuria", "sugar"], about: "sugar in the urine", pos: "Sugar in urine usually means blood sugar has been high enough to spill over, which is a reason to check for diabetes." },
  { id: "u_ket", name: "Urine ketones", panel: "Urinalysis", aliases: ["ketones", "urine ketones", "ketone", "ketone bodies", "acetone"], about: "ketones, made when the body burns fat for energy", pos: "Ketones appear with fasting, vomiting or a low-carb diet. With high blood sugar they can be a warning sign of a diabetes emergency." },
  { id: "u_bld", name: "Urine blood", panel: "Urinalysis", aliases: ["blood (urine)", "urine blood", "haematuria", "hematuria", "occult blood", "rbc (urine)", "blood"], about: "blood in the urine", pos: "Blood in urine can come from a urine infection, kidney stones, a period, hard exercise or, in Nigeria, schistosomiasis (bilharzia). It should be followed up, especially if it persists." },
  { id: "u_leu", name: "Urine leukocytes", panel: "Urinalysis", aliases: ["leukocytes", "leucocytes", "wbc", "leukocytes (urine)", "urine leukocytes", "leucocytes (urine)", "leukocyte esterase", "pus cells", "urine wbc"], about: "white cells in the urine", pos: "White cells in urine often point to a urine infection, especially together with nitrite." },
  { id: "u_nit", name: "Urine nitrite", panel: "Urinalysis", aliases: ["nitrite", "nitrites", "urine nitrite"], about: "nitrite, made by some bacteria in the urine", pos: "A positive nitrite strongly suggests a bacterial urine infection." },
];

// Screening tests whose positive result carries stigma and needs counselling.
// Labwise never lets the AI write about these: the text is fixed, and every
// reactive result points to confirmatory testing and counselling.
export const SENSITIVE = [
  {
    id: "hiv", name: "HIV screening", panel: "Screening",
    aliases: ["hiv", "hiv 1&2", "hiv 1 & 2", "hiv i & ii", "hiv screening", "retroviral screening", "rvs", "rvst", "hiv antibody"],
    reactive: "A reactive HIV screening result is not a diagnosis. Screening tests sometimes react falsely, so the result must be confirmed with a different test, with counselling, at a clinic or testing centre. If it is confirmed, HIV treatment in Nigeria is free at government-supported centres and works very well: people on treatment live long, healthy lives and do not pass the virus on.",
    negative: "Non-reactive means no HIV antibodies were found. If you had a possible exposure in the last three months, a repeat test later is advised because very recent infections can be missed.",
  },
  {
    id: "hbsag", name: "Hepatitis B (HBsAg)", panel: "Screening",
    aliases: ["hbsag", "hepatitis b", "hepatitis b surface antigen", "hbs ag", "hbv", "hep b"],
    reactive: "A positive HBsAg result means hepatitis B virus was found and needs follow-up with a doctor: further blood tests show whether it is a new or long-standing infection and whether treatment is needed. Many people with hepatitis B live normal lives with monitoring. Household members and partners can be tested and vaccinated.",
    negative: "Negative means hepatitis B surface antigen was not found. If you are not vaccinated, ask about the hepatitis B vaccine.",
  },
  {
    id: "hcv", name: "Hepatitis C (HCV)", panel: "Screening",
    aliases: ["hcv", "hepatitis c", "anti-hcv", "anti hcv", "hcv antibody", "hep c"],
    reactive: "A reactive hepatitis C antibody result means you have met the virus at some point. A follow-up test (HCV RNA) shows whether it is still active. Hepatitis C can now be cured with tablets taken for a few months.",
    negative: "Non-reactive means no hepatitis C antibodies were found.",
  },
  {
    id: "vdrl", name: "Syphilis (VDRL)", panel: "Screening",
    aliases: ["vdrl", "rpr", "syphilis", "tpha", "treponema"],
    reactive: "A reactive syphilis screening result needs a confirmatory test and a doctor's review. Some other conditions and pregnancy can cause false reactions. If it is confirmed, syphilis is cured with antibiotics given by a clinician, and partners should be tested too.",
    negative: "Non-reactive means no sign of syphilis was found.",
  },
];

export const ALL = [...NUMERIC, ...QUALITATIVE, ...SENSITIVE];
export const BY_ID = Object.fromEntries(ALL.map((t) => [t.id, t]));
