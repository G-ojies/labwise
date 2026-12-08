// Sample reports (made up, no real patient). Each has an image for the full
// photo flow and the same rows typed out, used if reading the photo fails.

export const SAMPLES = {
  fbc: {
    title: "Full blood count and malaria parasite",
    image: "samples/fbc.jpg",
    sex: "f", age: 24,
    rows: [
      { section: "Full Blood Count", name: "Haemoglobin", value: "9.2", unit: "g/dL", range: "12.0 - 15.5" },
      { section: "Full Blood Count", name: "PCV", value: "28", unit: "%", range: "36 - 46" },
      { section: "Full Blood Count", name: "Total WBC", value: "6,800", unit: "/mm3", range: "4,000 - 11,000" },
      { section: "Full Blood Count", name: "Neutrophils", value: "52", unit: "%", range: "40 - 75" },
      { section: "Full Blood Count", name: "Lymphocytes", value: "38", unit: "%", range: "20 - 45" },
      { section: "Full Blood Count", name: "Platelets", value: "98", unit: "x10^9/L", range: "150 - 400" },
      { section: "Full Blood Count", name: "MCV", value: "71", unit: "fL", range: "80 - 100" },
      { section: "Full Blood Count", name: "MCH", value: "23", unit: "pg", range: "27 - 33" },
      { section: "Parasitology", name: "Malaria Parasite (MP)", value: "Seen ++ (P. falciparum)", unit: "", range: "" },
      { section: "Haematology", name: "Genotype", value: "AS", unit: "", range: "" },
    ],
  },
  typhoid: {
    title: "Widal test and urinalysis",
    image: "samples/typhoid.jpg",
    sex: "m", age: 31,
    rows: [
      { section: "Widal", name: "S. Typhi O", value: "1:160", unit: "", range: "" },
      { section: "Widal", name: "S. Typhi H", value: "1:80", unit: "", range: "" },
      { section: "Widal", name: "S. Paratyphi A O", value: "1:40", unit: "", range: "" },
      { section: "Widal", name: "S. Paratyphi B H", value: "1:80", unit: "", range: "" },
      { section: "Parasitology", name: "Malaria Parasite", value: "Not seen", unit: "", range: "" },
      { section: "Urinalysis", name: "Protein", value: "Trace", unit: "", range: "" },
      { section: "Urinalysis", name: "Glucose", value: "Nil", unit: "", range: "" },
      { section: "Urinalysis", name: "Leukocytes", value: "++", unit: "", range: "" },
      { section: "Urinalysis", name: "Nitrite", value: "Positive", unit: "", range: "" },
      { section: "Serology", name: "HBsAg", value: "Non-reactive", unit: "", range: "" },
    ],
  },
  chem: {
    title: "Blood sugar, kidney function and electrolytes",
    image: "samples/chem.jpg",
    sex: "m", age: 58,
    rows: [
      { section: "Chemistry", name: "Fasting Blood Sugar", value: "142", unit: "mg/dL", range: "70 - 100" },
      { section: "Chemistry", name: "HbA1c", value: "7.4", unit: "%", range: "4.0 - 5.6" },
      { section: "Kidney Function", name: "Urea", value: "9.6", unit: "mmol/L", range: "2.5 - 7.8" },
      { section: "Kidney Function", name: "Creatinine", value: "168", unit: "umol/L", range: "62 - 115" },
      { section: "Electrolytes", name: "Sodium", value: "138", unit: "mmol/L", range: "135 - 145" },
      { section: "Electrolytes", name: "Potassium", value: "6.6", unit: "mmol/L", range: "3.5 - 5.1" },
      { section: "Electrolytes", name: "Chloride", value: "101", unit: "mmol/L", range: "98 - 107" },
      { section: "Electrolytes", name: "Bicarbonate", value: "20", unit: "mmol/L", range: "22 - 29" },
      { section: "Lipid Profile", name: "Total Cholesterol", value: "5.9", unit: "mmol/L", range: "< 5.2" },
      { section: "Lipid Profile", name: "HDL Cholesterol", value: "0.9", unit: "mmol/L", range: "> 1.0" },
    ],
  },
};
