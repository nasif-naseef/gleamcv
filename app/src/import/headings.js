import { plain } from "./fold.js";

// Section headings in English, German, French, Spanish, Portuguese, Dutch and
// Italian. Each entry: the section it starts, then the phrases (accents and
// case do not matter). The language comes from where a phrase is unique to it,
// so the page can be set to the language of the resume.
const SECTIONS = {
  summary: {
    en: ["summary", "profile", "professional summary", "career summary", "about", "about me", "objective", "career objective", "personal statement", "personal profile", "professional profile", "introduction"],
    de: ["profil", "berufsprofil", "über mich", "zusammenfassung", "kurzprofil", "persönliches profil", "kurzbeschreibung", "ziel"],
    fr: ["profil", "profil professionnel", "résumé", "à propos", "à propos de moi", "objectif", "objectif professionnel", "présentation"],
    es: ["perfil", "perfil profesional", "resumen", "sobre mí", "objetivo", "objetivo profesional", "resumen profesional"],
    pt: ["perfil", "perfil profissional", "resumo", "sobre mim", "objetivo", "resumo profissional", "apresentação"],
    nl: ["profiel", "over mij", "samenvatting", "persoonlijk profiel", "professioneel profiel", "doelstelling"],
    it: ["profilo", "profilo professionale", "sommario", "chi sono", "obiettivo", "sintesi", "presentazione"],
  },
  experience: {
    en: ["experience", "work experience", "professional experience", "employment", "employment history", "work history", "career history", "relevant experience", "experience and employment", "career"],
    de: ["berufserfahrung", "erfahrung", "beruflicher werdegang", "werdegang", "berufliche erfahrung", "arbeitserfahrung", "praxiserfahrung", "berufliche stationen", "beruflicher hintergrund"],
    fr: ["expérience professionnelle", "expériences professionnelles", "expérience", "expériences", "parcours professionnel", "emplois", "historique professionnel"],
    es: ["experiencia", "experiencia laboral", "experiencia profesional", "trayectoria profesional", "historial laboral"],
    pt: ["experiência", "experiência profissional", "experiência de trabalho", "histórico profissional", "percurso profissional", "experiência laboral"],
    nl: ["werkervaring", "ervaring", "loopbaan", "arbeidsverleden", "professionele ervaring", "relevante werkervaring"],
    it: ["esperienza", "esperienza lavorativa", "esperienza professionale", "esperienze lavorative", "esperienze professionali", "percorso professionale"],
  },
  education: {
    en: ["education", "academic background", "qualifications", "academic qualifications", "education and training", "academic history", "studies"],
    de: ["ausbildung", "bildung", "bildungsweg", "studium", "akademische ausbildung", "schulbildung", "schulische ausbildung", "ausbildung und studium", "akademischer werdegang"],
    fr: ["formation", "formations", "éducation", "parcours académique", "études", "diplômes", "formation académique"],
    es: ["educación", "formación", "formación académica", "estudios", "educación y formación", "estudios realizados"],
    pt: ["educação", "formação", "formação académica", "formação acadêmica", "escolaridade", "habilitações", "habilitações literárias", "estudos"],
    nl: ["opleiding", "opleidingen", "onderwijs", "studie", "opleiding en training", "scholing"],
    it: ["istruzione", "formazione", "istruzione e formazione", "titoli di studio", "formazione accademica", "studi"],
  },
  skills: {
    en: ["skills", "technical skills", "key skills", "core skills", "core competencies", "competencies", "top skills", "expertise", "technologies", "skills and tools", "areas of expertise", "tools"],
    de: ["kenntnisse", "fähigkeiten", "kompetenzen", "fachkenntnisse", "edv kenntnisse", "it kenntnisse", "skills", "technische kenntnisse", "stärken", "it skills"],
    fr: ["compétences", "compétences clés", "compétences techniques", "savoir faire", "aptitudes"],
    es: ["habilidades", "competencias", "aptitudes", "conocimientos", "habilidades técnicas", "competencias clave"],
    pt: ["competências", "habilidades", "conhecimentos", "competências técnicas", "aptidões"],
    nl: ["vaardigheden", "competenties", "kennis", "technische vaardigheden", "kennis en vaardigheden"],
    it: ["competenze", "abilità", "competenze tecniche", "conoscenze", "competenze chiave", "capacità"],
  },
  contact: {
    en: ["contact", "contact details", "personal details", "personal information", "details", "contact information", "get in touch"],
    de: ["kontakt", "kontaktdaten", "persönliche daten", "persönliche angaben", "angaben zur person", "kontaktinformationen"],
    fr: ["contact", "coordonnées", "informations personnelles", "informations de contact", "état civil"],
    es: ["contacto", "datos personales", "datos de contacto", "información de contacto"],
    pt: ["contato", "contacto", "dados pessoais", "informações de contato", "informação pessoal"],
    nl: ["contact", "contactgegevens", "persoonlijke gegevens", "persoonsgegevens"],
    it: ["contatti", "contatto", "dati personali", "recapiti", "informazioni personali", "informazioni di contatto"],
  },
  projects: {
    en: ["projects", "personal projects", "selected projects", "side projects", "key projects", "portfolio"],
    de: ["projekte", "ausgewählte projekte", "projekterfahrung", "persönliche projekte"],
    fr: ["projets", "projets personnels", "réalisations", "projets réalisés"],
    es: ["proyectos", "proyectos personales", "proyectos destacados"],
    pt: ["projetos", "projectos", "projetos pessoais", "projetos selecionados"],
    nl: ["projecten", "persoonlijke projecten", "geselecteerde projecten"],
    it: ["progetti", "progetti personali", "progetti selezionati"],
  },
  certificates: {
    en: ["certifications", "certificates", "licenses and certifications", "licences and certifications", "courses", "training", "courses and certifications", "professional development", "licenses", "certification"],
    de: ["zertifikate", "zertifizierungen", "weiterbildung", "fortbildungen", "fortbildung", "kurse", "lizenzen und zertifikate", "weiterbildungen"],
    fr: ["certifications", "certificats", "formations complémentaires", "formation continue", "stages et formations", "diplômes et certifications"],
    es: ["certificaciones", "certificados", "cursos", "formación complementaria", "cursos y certificaciones", "licencias y certificaciones"],
    pt: ["certificações", "certificados", "cursos", "formação complementar", "licenças e certificações", "certificacoes"],
    nl: ["certificeringen", "certificaten", "cursussen", "trainingen", "cursussen en certificeringen"],
    it: ["certificazioni", "certificati", "corsi", "corsi di formazione", "licenze e certificazioni", "formazione complementare"],
  },
  languages: {
    en: ["languages", "language skills", "spoken languages"],
    de: ["sprachen", "sprachkenntnisse", "fremdsprachen"],
    fr: ["langues", "compétences linguistiques", "langues étrangères"],
    es: ["idiomas", "lenguas", "competencias lingüísticas"],
    pt: ["idiomas", "línguas", "competências linguísticas", "linguas"],
    nl: ["talen", "talenkennis", "taalvaardigheid"],
    it: ["lingue", "conoscenze linguistiche", "competenze linguistiche", "lingue straniere"],
  },
  volunteering: {
    en: ["volunteering", "volunteer experience", "volunteer work", "community", "community involvement", "volunteer", "extracurricular activities"],
    de: ["ehrenamt", "ehrenamtliches engagement", "freiwilligenarbeit", "ehrenamtliche tätigkeit", "soziales engagement", "engagement"],
    fr: ["bénévolat", "activités associatives", "engagement associatif", "vie associative", "engagements"],
    es: ["voluntariado", "experiencia de voluntariado", "actividades de voluntariado"],
    pt: ["voluntariado", "trabalho voluntário", "experiência de voluntariado", "atividade associativa"],
    nl: ["vrijwilligerswerk", "vrijwilligers ervaring", "maatschappelijke betrokkenheid"],
    it: ["volontariato", "esperienze di volontariato", "attività di volontariato"],
  },
  interests: {
    en: ["interests", "hobbies", "hobbies and interests", "personal interests", "activities", "interests and hobbies"],
    de: ["interessen", "hobbys", "hobbies", "freizeit", "persönliche interessen"],
    fr: ["centres d intérêt", "loisirs", "intérêts", "centres d'intérêt", "centres d’intérêt", "activités extra professionnelles"],
    es: ["intereses", "aficiones", "pasatiempos", "intereses personales"],
    pt: ["interesses", "hobbies", "passatempos", "interesses pessoais"],
    nl: ["interesses", "hobby s", "hobbys", "hobby's", "vrije tijd"],
    it: ["interessi", "hobby", "passioni", "interessi personali"],
  },
  achievements: {
    en: ["achievements", "awards", "honors", "honours", "honors and awards", "accomplishments", "awards and honors", "publications", "awards and achievements", "key achievements"],
    de: ["auszeichnungen", "erfolge", "ehrungen", "preise", "veröffentlichungen", "errungenschaften", "publikationen"],
    fr: ["distinctions", "réalisations clés", "prix", "récompenses", "publications", "prix et distinctions"],
    es: ["logros", "premios", "reconocimientos", "publicaciones", "premios y reconocimientos"],
    pt: ["conquistas", "prêmios", "premios", "realizações", "reconhecimentos", "publicações", "distinções"],
    nl: ["prestaties", "onderscheidingen", "prijzen", "publicaties", "behaalde resultaten"],
    it: ["riconoscimenti", "premi", "risultati", "pubblicazioni", "traguardi", "risultati raggiunti"],
  },
  references: {
    en: ["references", "referees", "recommendations"],
    de: ["referenzen", "empfehlungen"],
    fr: ["références", "recommandations"],
    es: ["referencias", "recomendaciones"],
    pt: ["referências", "referencias", "recomendações"],
    nl: ["referenties", "aanbevelingen"],
    it: ["referenze", "referenti", "raccomandazioni"],
  },
};

// phrase -> { id, langs[] }
const INDEX = new Map();
for (const [id, byLang] of Object.entries(SECTIONS)) {
  for (const [lang, phrases] of Object.entries(byLang)) {
    for (const phrase of phrases) {
      const key = plain(phrase);
      const hit = INDEX.get(key);
      if (!hit) INDEX.set(key, { id, langs: [lang] });
      else if (hit.id === id && !hit.langs.includes(lang)) hit.langs.push(lang);
    }
  }
}

// If the line is a section heading we know, { id, langs }; else null.
// A heading is short and says nothing else, though it may carry a colon, a count or "(continued)".
export function headingKind(text) {
  if (text.length > 60) return null;
  const cleaned = text.replace(/\((?:continued|cont\.?|suite|forts\.?|continuación|continuação|vervolg|segue)\)/i, "").replace(/^\s*\d+[.)]\s*/, "");
  return INDEX.get(plain(cleaned)) ?? null;
}

export const LANGUAGES = ["en", "de", "fr", "es", "pt", "nl", "it"];
