// Invented people for the reading tests. Every name, company, school and
// address here is made up (the email and web addresses use reserved example
// domains). Dates are structured so a fixture can write them in any form; the
// form it wrote is what the score expects back.
export const PEOPLE = [
  {
    id: "maya", lang: "en", name: "Maya Okafor", title: "Product Manager", email: "maya.okafor@example.com", phone: "+44 20 7946 0000", location: "London, UK",
    linkedin: "linkedin.com/in/maya-okafor-example", github: "", site: "mayaokafor.example.com",
    summary: "Product manager with seven years of product work in B2B payments. I turn messy customer problems into small, shippable bets and measure what they changed.",
    jobs: [
      { title: "Senior Product Manager", company: "Ledgerline", from: [2022, 4], to: "now", bullets: ["Own invoicing for 4,000 business customers across a team of eight engineers and two designers.", "Cut failed payments by 31% by launching smart retries and card-updater, worth 1.2M a year.", "Replaced a quarterly roadmap with six-week bets reviewed against usage data."] },
      { title: "Product Manager", company: "Tillpoint", from: [2019, 6], to: [2022, 3], bullets: ["Launched self-serve onboarding; sign-up to first payment fell from 9 days to 2.", "Ran 40 customer interviews a quarter and fed them into a shared insight library."] },
      { title: "Business Analyst", company: "Northbank", from: [2017, 9], to: [2019, 5], bullets: ["Built the reporting that moved the payments team off spreadsheets."] },
    ],
    education: [{ school: "University of Leeds", course: "BSc Economics", from: [2014, 9], to: [2017, 6] }],
    skills: ["Product discovery", "Roadmapping", "SQL", "Experiment design", "Payments", "Stakeholder management"],
    languages: [["English", "Native"], ["French", "Intermediate"]],
  },
  {
    id: "jonas", lang: "de", name: "Jonas Brandtner", title: "Softwareentwickler", email: "jonas.brandtner@example.org", phone: "+49 89 1234 5678", location: "München, Deutschland",
    linkedin: "", github: "github.com/jbrandtner-example", site: "",
    summary: "Softwareentwickler mit acht Jahren Erfahrung in verteilten Systemen und Logistiksoftware. Ich schreibe Code, den andere gern lesen.",
    jobs: [
      { title: "Senior Softwareentwickler", company: "Frachtwerk GmbH", from: [2021, 3], to: "now", bullets: ["Leitung der Umstellung von einem Monolithen auf zwölf Dienste ohne Ausfallzeit.", "Senkung der Lieferzeit für neue Funktionen von sechs Wochen auf neun Tage."] },
      { title: "Softwareentwickler", company: "Nordlicht Systeme AG", from: [2017, 10], to: [2021, 2], bullets: ["Entwicklung der Routenplanung für 300 Lieferwagen.", "Einführung automatischer Tests, die Fehler im Betrieb halbierten."] },
      { title: "Werkstudent", company: "Isarbahn Technik", from: [2015, 4], to: [2017, 9], bullets: ["Pflege der internen Auswertungen für die Werkstätten."] },
    ],
    education: [{ school: "Technische Universität Isarstadt", course: "Informatik (Master)", from: [2012, 10], to: [2017, 3] }],
    skills: ["Java", "Kotlin", "PostgreSQL", "Kubernetes", "Domain-driven Design"],
    languages: [["Deutsch", "Muttersprache"], ["Englisch", "Fließend"]],
  },
  {
    id: "camille", lang: "fr", name: "Camille Verdier", title: "Responsable marketing", email: "camille.verdier@example.net", phone: "+33 1 23 45 67 89", location: "Lyon, France",
    linkedin: "", github: "", site: "camilleverdier.example.fr",
    summary: "Responsable marketing avec dix ans d'expérience dans la vente en ligne. Je relie les chiffres et les histoires pour faire grandir les marques.",
    jobs: [
      { title: "Responsable marketing digital", company: "Maison Brisset", from: [2020, 1], to: "now", bullets: ["Pilotage d'une équipe de six personnes et d'un budget de 900 000 euros.", "Hausse de 42 % des ventes en ligne en deux ans."] },
      { title: "Chargée de communication", company: "Atelier Lumen", from: [2016, 9], to: [2019, 12], bullets: ["Création de la newsletter lue chaque semaine par 25 000 clients."] },
    ],
    education: [{ school: "École supérieure de commerce de Rhône-Sud", course: "Master en marketing", from: [2013, 9], to: [2016, 6] }],
    skills: ["Référencement", "Analyse de données", "Gestion de budget", "Rédaction"],
    languages: [["Français", "Langue maternelle"], ["Anglais", "Courant"]],
  },
  {
    id: "lucia", lang: "es", name: "Lucía Montenegro", title: "Ingeniera de datos", email: "lucia.montenegro@example.com", phone: "+34 91 555 01 23", location: "Valencia, España",
    linkedin: "linkedin.com/in/lucia-montenegro-example", github: "github.com/lmontenegro-example", site: "",
    summary: "Ingeniera de datos con seis años construyendo canales de datos fiables para empresas de energía.",
    jobs: [
      { title: "Ingeniera de datos sénior", company: "Solaria Datos", from: [2021, 5], to: "now", bullets: ["Diseño del almacén de datos que alimenta los informes de 2.000 instalaciones solares.", "Reducción del coste mensual de la nube en un 35 %."] },
      { title: "Analista de datos", company: "Energía Levante", from: [2018, 2], to: [2021, 4], bullets: ["Automatización de la facturación mensual para 11.000 clientes."] },
    ],
    education: [{ school: "Universidad Politécnica del Turia", course: "Grado en Ingeniería Informática", from: [2013, 9], to: [2017, 6] }],
    skills: ["Python", "SQL", "Airflow", "dbt", "Modelado de datos"],
    languages: [["Español", "Nativo"], ["Inglés", "Avanzado"]],
  },
  {
    id: "tiago", lang: "pt", name: "Tiago Albuquerque", title: "Engenheiro civil", email: "tiago.albuquerque@example.com", phone: "+351 21 555 0100", location: "Porto, Portugal",
    linkedin: "", github: "", site: "",
    summary: "Engenheiro civil com experiência em pontes e estradas, dedicado a obras entregues no prazo e dentro do orçamento.",
    jobs: [
      { title: "Engenheiro responsável de obra", company: "Construções Douro", from: [2019, 3], to: "now", bullets: ["Coordenação de uma ponte de 240 metros com 60 trabalhadores.", "Entrega da obra duas semanas antes do prazo."] },
      { title: "Engenheiro estagiário", company: "Via Atlântica", from: [2017, 9], to: [2019, 2], bullets: ["Medição de quantidades e acompanhamento de três empreitadas."] },
    ],
    education: [{ school: "Faculdade de Engenharia do Norte", course: "Mestrado em Engenharia Civil", from: [2012, 9], to: [2017, 7] }],
    skills: ["AutoCAD", "Gestão de obra", "Orçamentação", "Segurança no trabalho"],
    languages: [["Português", "Nativo"], ["Inglês", "Avançado"]],
  },
  {
    id: "daan", lang: "nl", name: "Daan Vermeulen", title: "Projectleider", email: "daan.vermeulen@example.nl", phone: "+31 20 555 0142", location: "Utrecht, Nederland",
    linkedin: "linkedin.com/in/daan-vermeulen-example", github: "", site: "",
    summary: "Projectleider met negen jaar ervaring in de zorg en de bouw. Ik breng teams bij elkaar en maak afspraken die blijven staan.",
    jobs: [
      { title: "Senior projectleider", company: "Zorgbouw Utrecht BV", from: [2020, 8], to: "now", bullets: ["Leiding over de verbouwing van drie ziekenhuisafdelingen, binnen budget opgeleverd.", "Wekelijks overleg met 14 aannemers en twee gemeenten."] },
      { title: "Projectcoördinator", company: "Kanaalhuizen Groep", from: [2016, 1], to: [2020, 7], bullets: ["Planning en bewaking van 22 woningbouwprojecten."] },
    ],
    education: [{ school: "Hogeschool Domstad", course: "Bachelor Bouwkunde", from: [2011, 9], to: [2015, 7] }],
    skills: ["Planning", "Risicobeheer", "Contractbeheer", "Onderhandelen"],
    languages: [["Nederlands", "Moedertaal"], ["Engels", "Vloeiend"]],
  },
  {
    id: "giulia", lang: "it", name: "Giulia Ferraretto", title: "Responsabile amministrativa", email: "giulia.ferraretto@example.it", phone: "+39 06 555 0199", location: "Bologna, Italia",
    linkedin: "", github: "", site: "",
    summary: "Responsabile amministrativa con dodici anni di esperienza in piccole imprese manifatturiere.",
    jobs: [
      { title: "Responsabile amministrativa", company: "Ceramiche Rivalta Srl", from: [2018, 1], to: "now", bullets: ["Gestione della contabilità e del bilancio per 85 dipendenti.", "Riduzione dei tempi di incasso da 75 a 48 giorni."] },
      { title: "Impiegata contabile", company: "Studio Marchetti e Associati", from: [2012, 3], to: [2017, 12], bullets: ["Tenuta della contabilità di venti clienti."] },
    ],
    education: [{ school: "Università degli Studi di Emilia Orientale", course: "Laurea in Economia aziendale", from: [2007, 9], to: [2011, 12] }],
    skills: ["Contabilità", "Fatturazione elettronica", "Excel avanzato", "Controllo di gestione"],
    languages: [["Italiano", "Madrelingua"], ["Inglese", "Buono"]],
  },
  {
    id: "owen", lang: "en", name: "Owen Tanaka-Reyes", title: "Registered Nurse", email: "owen.tanaka.reyes@example.com", phone: "(555) 010-4477", location: "Denver, CO",
    linkedin: "linkedin.com/in/owen-tanaka-reyes-example", github: "", site: "",
    summary: "Registered nurse with five years on a busy cardiac ward. Calm in a crisis, careful with handovers.",
    jobs: [
      { title: "Charge Nurse", company: "Mesa Valley Hospital", from: [2022, 1], to: "now", bullets: ["Lead a shift of twelve nurses and four assistants on a 32-bed cardiac ward.", "Trained 18 new nurses on the unit's handover checklist."] },
      { title: "Staff Nurse", company: "Front Range Medical Center", from: [2019, 7], to: [2021, 12], bullets: ["Cared for six to eight patients a shift, with a 98% on-time medication record."] },
    ],
    education: [{ school: "University of Western Colorado", course: "BSN, Nursing", from: [2015, 8], to: [2019, 5] }],
    skills: ["Patient assessment", "Cardiac monitoring", "IV therapy", "Team leadership", "Charting"],
    languages: [["English", "Native"], ["Spanish", "Conversational"]],
  },
  {
    id: "priya", lang: "en", name: "Priya Venkataraman", title: "Frontend Developer", email: "priya.v@example.dev", phone: "+1 415 555 0133", location: "Toronto, Canada",
    linkedin: "linkedin.com/in/priya-venkataraman-example", github: "github.com/pvenkat-example", site: "priyav.example.dev",
    summary: "Frontend developer who cares about accessible interfaces and fast pages. Four years in fintech and one in a design agency.",
    jobs: [
      { title: "Frontend Developer", company: "Quillpay", from: [2021, 9], to: "now", bullets: ["Rebuilt the checkout flow in React, cutting load time by 40%.", "Led the move to a shared component library used by five teams."] },
      { title: "Junior Developer", company: "Brightmark Studio", from: [2019, 1], to: [2021, 8], bullets: ["Shipped 30 marketing sites for small businesses.", "Introduced keyboard and screen reader testing to every project."] },
    ],
    education: [{ school: "Lakeshore Institute of Technology", course: "Diploma in Web Development", from: [2017, 9], to: [2018, 12] }],
    skills: ["JavaScript", "React", "CSS", "Accessibility", "Testing", "Performance"],
    languages: [["English", "Native"], ["Tamil", "Fluent"]],
  },
  {
    id: "hana", lang: "en", name: "Hana Kowalczyk", title: "Operations Coordinator", email: "hana.kowalczyk@example.com", phone: "+48 22 555 01 55", location: "Warsaw, Poland",
    linkedin: "", github: "", site: "",
    summary: "Operations coordinator who keeps warehouses, drivers and customers talking to each other.",
    jobs: [
      { title: "Operations Coordinator", company: "Baltic Parcel Sp. z o.o.", from: [2020, 2], to: "now", bullets: ["Coordinate 45 drivers across three depots.", "Cut missed deliveries from 6% to 2%."] },
      { title: "Customer Service Agent", company: "Vistula Post", from: [2017, 5], to: [2020, 1], bullets: ["Answered 80 customer calls a day with a 94% satisfaction rating."] },
      { title: "Warehouse Assistant", company: "Nowy Sklad", from: [2015, 6], to: [2017, 4], bullets: ["Picked and packed orders; trained two new colleagues."] },
    ],
    education: [{ school: "Warsaw School of Logistics", course: "BA Logistics", from: [2012, 10], to: [2015, 6] }],
    skills: ["Route planning", "Customer service", "Inventory systems", "Polish", "English"],
    languages: [["Polish", "Native"], ["English", "Advanced"]],
  },
];

export const person = (id) => PEOPLE.find((p) => p.id === id);
