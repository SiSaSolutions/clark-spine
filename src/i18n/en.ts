/**
 * English dictionary — the canonical shape for all locales.
 *
 * `Dictionary = typeof en` (see ./dictionaries.ts), so every other locale file
 * must structurally match this object. Keys and array lengths are also verified
 * at build time by `scripts/check-translations.ts`.
 *
 * Content is factual and non-promissory. Items requiring business sign-off are
 * tracked in UNVERIFIED.md and must be confirmed before launch. `icon` values
 * are locale-neutral keys resolved to icons in `@/components/ui/Icon`.
 */
const en = {
  meta: {
    siteName: "Clark Spine and Pain Relief",
    defaultTitle: "Clark Spine and Pain Relief | Chiropractor in Clark, NJ",
    defaultDescription:
      "Dr. James Garabo, DC provides chiropractic and pain-relief care in Clark, New Jersey, with a focus on spine pain and motor vehicle accident injuries.",
    ogImageAlt: "Clark Spine and Pain Relief in Clark, New Jersey",
  },

  common: {
    skipToContent: "Skip to main content",
    call: "Call",
    email: "Email",
    fax: "Fax",
    address: "Address",
    officeHours: "Office Hours",
    closed: "Closed",
    byAppointment: "By appointment only",
    getDirections: "Get directions",
    menu: "Menu",
    closeMenu: "Close menu",
    openMenu: "Open menu",
    language: "Language",
    currentLanguage: "English",
    breadcrumb: "Breadcrumb",
  },

  nav: {
    home: "Home",
    about: "About",
    services: "Services",
    autoAccidents: "Auto Accident Care",
    patientCenter: "Patient Center",
    contact: "Contact",
    schedule: "Schedule Appointment",
    patientForms: "Patient Forms",
  },

  footer: {
    orgName: "Garabo Chiropractic Health Center, PC",
    description:
      "Chiropractic and pain-relief care in Clark, New Jersey, with a focus on spine pain and motor vehicle accident injuries.",
    quickLinks: "Quick Links",
    contactHeading: "Contact",
    hoursHeading: "Office Hours",
    rightsReserved: "All rights reserved.",
    disclaimer:
      "The information on this website is for general educational purposes only and does not constitute medical advice or create a doctor–patient relationship.",
    days: {
      monday: "Monday",
      tuesday: "Tuesday",
      wednesday: "Wednesday",
      thursday: "Thursday",
      friday: "Friday",
      saturday: "Saturday",
      sunday: "Sunday",
    },
    daysShort: {
      monday: "Mon",
      tuesday: "Tue",
      wednesday: "Wed",
      thursday: "Thu",
      friday: "Fri",
      saturday: "Sat",
      sunday: "Sun",
    },
  },

  home: {
    metaTitle: "Clark Spine and Pain Relief | Chiropractor in Clark, NJ",
    metaDescription:
      "Chiropractic care for back pain, neck pain, sciatica and auto-accident injuries in Clark, New Jersey. Dr. James Garabo, DC. Schedule an appointment today.",
    hero: {
      eyebrow: "Accepting new patients · Clark, NJ",
      titleSegments: [
        { text: "Relief for ", accent: false },
        { text: "Auto Accident & Spine", accent: true },
        { text: " Pain", accent: false },
      ],
      subtitle:
        "Experienced care for whiplash, neck pain, back pain, sciatica, and other injuries following a motor vehicle accident — plus everyday chiropractic care for spine and pain.",
      provider: "Dr. James Garabo, DC",
      providerNote: "Trauma Qualified · MRI Qualified · More than 35 years of experience",
      primaryCta: "Schedule an Appointment",
      secondaryCta: "Auto Accident Care",
      callLabel: "or call",
    },
    stats: {
      heading: "Practice at a glance",
      items: [
        { value: "35+", label: "Years of experience" },
        { value: "1991", label: "Established in Clark, NJ" },
        { value: "Palmer", label: "College of Chiropractic" },
        { value: "MCO-3710", label: "NJ Chiropractic License" },
      ],
    },
    autoAccident: {
      eyebrow: "Auto Accident Injury Care",
      heading: "Recently in a car accident?",
      body: "After a motor vehicle accident, a chiropractic evaluation can help identify injuries and start a clear treatment plan. Some symptoms are not obvious right away and can develop over the following days.",
      issuesLabel: "Symptoms we commonly evaluate",
      issues: [
        "Whiplash and neck pain",
        "Back pain and stiffness",
        "Headaches",
        "Radiating pain, numbness, or tingling",
        "Concussion and orthopedic injuries",
      ],
      provideLabel: "In-office evaluation and documentation",
      provides: [
        "On-site X-rays and a physical and neurological examination",
        "MRI interpretation, correlated with your symptoms",
        "Thorough records and reports for insurers and attorneys",
        "Prompt referrals for MRI and to specialists",
      ],
      note: "The practice has cared for motor vehicle accident patients in New Jersey for more than three decades.",
      primaryCta: "Auto Accident Care",
      secondaryCta: "Schedule an Appointment",
    },
    services: {
      eyebrow: "What We Treat",
      heading: "Comprehensive spine & pain care",
      body: "Focused chiropractic care for a range of spinal conditions and musculoskeletal injuries — with auto accident recovery as a primary specialty.",
      featured: {
        badge: "Primary specialty",
        title: "Auto accident injuries",
        body: "Evaluation, treatment, and thorough documentation for whiplash, disc injuries, and spinal trauma following a motor vehicle accident.",
        conditionsLabel: "Commonly treated",
        conditions: [
          "Whiplash (WAD)",
          "Disc herniation",
          "Soft-tissue injuries",
          "Radiating pain",
        ],
        cta: "Auto Accident Care",
      },
      items: [
        {
          icon: "spine",
          title: "Back pain",
          body: "Care for upper, mid, and lower back pain.",
        },
        { icon: "neck", title: "Neck pain", body: "Cervical spine pain and stiffness." },
        {
          icon: "sciatica",
          title: "Sciatica",
          body: "Sciatic nerve pain and radiculopathy.",
        },
        {
          icon: "orthopedic",
          title: "Orthopedic injuries",
          body: "Knee, shoulder, arm, hand, and foot injuries.",
        },
        {
          icon: "shockwave",
          title: "Shock wave therapy",
          body: "Acoustic pressure-wave therapy for injured soft tissue, when clinically indicated.",
        },
        {
          icon: "mri",
          title: "MRI interpretation",
          body: "Review and reporting of spinal imaging.",
        },
      ],
      exploreCta: "Explore all services",
    },
    approach: {
      heading: "A straightforward path to relief",
      steps: [
        {
          title: "Schedule an appointment",
          body: "Schedule online or call the office. New patients are welcome.",
        },
        {
          title: "In-office evaluation",
          body: "A thorough examination and any needed imaging lead to an accurate diagnosis.",
        },
        {
          title: "Your care plan",
          body: "A short-term, individualized treatment plan focused on relieving your pain.",
        },
        {
          title: "Begin care and track progress",
          body: "Start your plan and review progress at each visit, adjusting as you improve.",
        },
      ],
    },
    cta: {
      heading: "Ready to get started?",
      body: "Schedule an appointment online, or call the office and our team will help you find a time.",
      button: "Schedule an Appointment",
    },
  },

  about: {
    metaTitle: "About Dr. James Garabo, DC",
    metaDescription:
      "Meet Dr. James Garabo, DC — a Palmer College of Chiropractic graduate, licensed in New Jersey since 1989, who founded Clark Spine and Pain Relief in Clark, NJ in 1991.",
    heroEyebrow: "About",
    heroTitle: "Chiropractic care in Clark since 1991",
    heroSubtitle:
      "Clark Spine and Pain Relief is the practice of Dr. James Garabo, DC, serving Clark, New Jersey and the surrounding communities.",
    imageAlt:
      "Dr. James Garabo, DC, owner and clinic director of Clark Spine and Pain Relief",
    doctor: {
      eyebrow: "Meet the Doctor",
      heading: "James Garabo, DC",
      role: "Owner and Clinic Director",
      paragraphs: [
        "Dr. James Garabo founded Clark Spine and Pain Relief — Garabo Chiropractic Health Center, PC — in Clark, New Jersey in 1991, and has led the practice ever since. He earned his Doctor of Chiropractic degree from Palmer College of Chiropractic in Davenport, Iowa in 1988 and has been licensed in New Jersey since 1989.",
        "His day-to-day work centers on mechanical spine pain: back and neck pain, sciatica, headaches, and radiating pain, along with injuries from car accidents and falls. Much of his continued study has gone into spinal imaging — he is MRI qualified and hospital qualified, and has completed a mini-fellowship in neuroradiology — and into the care of trauma-related injuries, and he brings expert witness and courtroom experience to injury cases.",
        "Every plan of care begins with an examination and a plain explanation of what the findings mean. Treatment is matched to the individual, and imaging or a referral to another provider is recommended when that is the right next step.",
      ],
    },
    highlights: {
      label: "The practice at a glance",
      items: [
        { value: "35+ years", label: "Caring for patients in New Jersey" },
        { value: "Since 1991", label: "Serving Clark and nearby towns" },
        { value: "Palmer College", label: "Doctor of Chiropractic, 1988" },
        { value: "Trauma qualified", label: "Collision and injury care" },
      ],
    },
    credentials: {
      eyebrow: "Credentials",
      heading: "Education and career foundation",
      intro:
        "The training, licensure, and clinical experience behind Dr. Garabo's approach to patient care.",
      education: {
        title: "Education",
        items: [
          {
            main: "Doctor of Chiropractic",
            sub: "Palmer College of Chiropractic · Davenport, IA · 1988",
          },
          {
            main: "National Board of Chiropractic Examiners",
            sub: "Parts I and II · 1986–1987",
          },
        ],
      },
      licensure: {
        title: "Licensure",
        items: [
          { main: "New Jersey chiropractic license", sub: "Active · #MCO-3710" },
          { main: "Licensed and practicing since 1989", sub: "" },
        ],
      },
      leadership: {
        title: "Practice leadership",
        items: [
          {
            main: "Founder, Owner, and Clinic Director",
            sub: "Clark Spine and Pain Relief · Clark, NJ · 1991 – Present",
          },
          {
            main: "Associate Doctor",
            sub: "Delano Family Chiropractic Center · Bloomfield, NJ · 1989 – 1991",
          },
          {
            main: "Expert witness and courtroom experience",
            sub: "Medical-legal testimony in injury cases",
          },
        ],
      },
      training: {
        title: "Advanced clinical training",
        items: [
          { main: "Trauma qualified", sub: "Care for collision and injury cases" },
          { main: "Academy of Chiropractic trauma team", sub: "Member since 2018" },
          { main: "MRI qualified", sub: "Spinal MRI interpretation" },
          { main: "Hospital qualified", sub: "" },
          { main: "Mini-fellowship in neuroradiology", sub: "Advanced imaging study" },
          {
            main: "Training in accident reconstruction",
            sub: "Postgraduate coursework in crash dynamics and collision forces",
          },
          {
            main: "Training in impairment evaluation",
            sub: "Coursework on the AMA Guides to the Evaluation of Permanent Impairment",
          },
        ],
      },
    },
    focus: {
      eyebrow: "Areas of focus",
      heading: "Areas of advanced study",
      intro:
        "Subjects Dr. Garabo has spent additional time studying, and what each one means for your visit.",
      items: [
        {
          title: "Spine imaging and MRI",
          body: "Reading spinal MRI and X-ray studies, including new injuries alongside older wear and tear, and matching the findings to your symptoms and exam.",
        },
        {
          title: "Spinal biomechanics",
          body: "How the spine moves and stays stable, and how ligament or disc injuries can change that movement, so care targets the source of pain.",
        },
        {
          title: "Trauma and collision injuries",
          body: "How crash forces affect the body, and evaluating injuries from car accidents and falls, including symptoms that surface days later.",
        },
        {
          title: "Orthopedic and neurological evaluation",
          body: "Hands-on and neurological testing that helps separate nerve involvement from joint or muscle pain.",
        },
        {
          title: "Rehabilitation and active care",
          body: "Movement and exercise work that helps the progress made in the office hold between visits.",
        },
        {
          title: "Documentation and collaborative care",
          body: "Clear records and reports for your primary doctor, a specialist, or an attorney when your case calls for them.",
        },
      ],
    },
    approach: {
      eyebrow: "How we work",
      heading: "Approach to patient care",
      intro:
        "Three things you can expect at Clark Spine and Pain Relief, from the first visit onward.",
      items: [
        {
          title: "Careful evaluation",
          body: "Your visit starts with your history and an examination, with imaging when it is needed — before any treatment plan is set.",
        },
        {
          title: "Clear treatment plans",
          body: "You are told what the findings mean, what care is recommended, and what to expect as you go, in plain language.",
        },
        {
          title: "Individualized care",
          body: "Treatment is matched to your findings, your health history, and what your body is ready for — not a fixed routine.",
        },
      ],
    },
    insurance: {
      heading: "Insurance and coverage",
      body: "Coverage and participation vary by plan. The Patient Center lists the insurance plans and payment options this practice works with, and our office can help confirm your benefits before your first visit.",
      linkLabel: "See insurance and payment options",
    },
  },

  services: {
    metaTitle: "Chiropractic Services in Clark, NJ | Clark Spine",
    metaDescription:
      "Chiropractic services at Clark Spine and Pain Relief: care for back and neck pain, sciatica, headaches, auto accident injuries, plus on-site diagnostics.",
    heroEyebrow: "What We Do",
    heroTitle: "Our services",
    heroSubtitle: "Comprehensive chiropractic care, all under one roof.",
    conditionsLabel: "Conditions addressed",
    accidentLink: "Auto accident injury care",
    credentialsNote: {
      body: "Dr. James Garabo, DC is MRI qualified, hospital qualified, and trauma qualified, and has completed a mini-fellowship in neuroradiology.",
      linkLabel: "See Dr. Garabo’s training and credentials",
    },
    categories: [
      {
        id: "conditions",
        title: "Conditions we treat",
        description:
          "From acute injuries to chronic spinal conditions, we provide targeted care for a range of musculoskeletal diagnoses.",
        items: [
          {
            icon: "car",
            title: "Auto accident injuries",
            body: "Evaluation, treatment, and documentation of injuries from motor vehicle accidents, including whiplash and disc injuries.",
            conditions: [
              "Whiplash (WAD)",
              "Disc herniation",
              "Soft-tissue injuries",
              "Radiculopathy from trauma",
            ],
          },
          {
            icon: "spine",
            title: "Back pain",
            body: "Care for upper, mid, and lower back pain using chiropractic adjustments, soft-tissue therapy, and rehabilitation strategies.",
            conditions: [
              "Disc herniation",
              "Lumbar sprain / strain",
              "Facet syndrome",
              "Spinal stenosis",
            ],
          },
          {
            icon: "neck",
            title: "Neck pain",
            body: "Diagnosis and management of cervical mechanical pain, including whiplash injuries from auto accidents.",
            conditions: [
              "Cervical disc herniation",
              "Whiplash (WAD)",
              "Cervical radiculopathy",
              "Muscle spasm",
            ],
          },
          {
            icon: "sciatica",
            title: "Sciatica",
            body: "Identifying the source of radiating leg pain and building a targeted treatment plan.",
            conditions: [
              "Lumbar disc herniation",
              "Piriformis syndrome",
              "Spinal stenosis",
              "Nerve-root compression",
            ],
          },
          {
            icon: "headache",
            title: "Headaches",
            body: "Assessment and conservative management of headaches with a cervical (neck-related) component.",
            conditions: [
              "Cervicogenic headaches",
              "Tension headaches",
              "Post-concussion headaches",
            ],
          },
          {
            icon: "nerve",
            title: "Radiating pain",
            body: "Care for pain, numbness, or weakness that radiates from the spine into the limbs, correlating findings with imaging.",
            conditions: [
              "Upper-extremity radiculopathy",
              "Lower-extremity radiculopathy",
            ],
          },
          {
            icon: "orthopedic",
            title: "Orthopedic injuries",
            body: "Evaluation and care for injuries to the joints and extremities, with referral to an orthopedic specialist when needed.",
            conditions: ["Knees", "Shoulders", "Arms and hands", "Feet"],
          },
          {
            icon: "concussion",
            title: "Concussion",
            body: "A concussion can be a traumatic brain injury (TBI) or a mild traumatic brain injury (mTBI). We evaluate head and neck injuries after a fall or collision and refer you to the appropriate specialist when necessary.",
            conditions: ["Post-concussion headaches", "Neck injuries with head trauma"],
          },
          {
            icon: "anxiety",
            title: "Anxiety",
            body: "Stress and anxiety often follow an injury or accident. We take these symptoms into account in your care and refer you to the right provider when appropriate.",
            conditions: ["Post-accident anxiety", "Stress related to pain or injury"],
          },
        ],
      },
      {
        id: "treatments",
        title: "Treatments & therapies",
        description:
          "Hands-on, evidence-informed treatments designed to relieve pain and support the body's natural healing.",
        items: [
          {
            icon: "adjustment",
            title: "Spinal manipulation",
            body: "Precise, controlled chiropractic adjustments to restore joint motion and reduce pain. Techniques are tailored to each patient's condition, age, and comfort, with low-force options available.",
            conditions: [],
          },
          {
            icon: "shockwave",
            title: "Shock wave therapy",
            body: "Extracorporeal shock wave therapy uses acoustic pressure waves to support healing in injured soft tissues. Suitability is determined on a case-by-case basis.",
            conditions: [],
          },
          {
            icon: "orthotics",
            title: "Foot Levelers custom orthotics",
            body: "Custom-made Foot Levelers orthotics that support the arches of the feet and help improve posture and alignment from the ground up.",
            conditions: [],
          },
          {
            icon: "ultrasound",
            title: "Therapeutic ultrasound",
            body: "High-frequency sound waves applied to injured muscles, tendons, and ligaments to deliver gentle, deep heat to the tissue. Used as part of your care plan when clinically indicated.",
            conditions: [],
          },
          {
            icon: "estim",
            title: "Electrical muscle stimulation",
            body: "A mild electrical current, delivered through pads placed on the skin, that stimulates the muscles. Used alongside hands-on care to address muscle spasm and discomfort as part of your care plan.",
            conditions: [],
          },
          {
            icon: "rehab",
            title: "Therapeutic exercise and rehab programs",
            body: "Guided exercises and home programs that build strength, flexibility, and stability, so the progress made in the office holds between visits.",
            conditions: [],
          },
        ],
      },
      {
        id: "diagnostics",
        title: "Diagnostics & evaluation",
        description:
          "In-office diagnostic capabilities that support an accurate diagnosis from your first visit.",
        items: [
          {
            icon: "xray",
            title: "On-site X-rays",
            body: "Digital X-ray imaging performed in the office to help identify spinal misalignment, fractures, and structural changes — useful in post-accident evaluations.",
            conditions: [],
          },
          {
            icon: "exam",
            title: "Physical examinations",
            body: "A thorough physical and neurological examination — orthopedic testing, neurological assessment, range of motion, and strength testing — before treatment begins.",
            conditions: [],
          },
          {
            icon: "mri",
            title: "MRI interpretation",
            body: "Review and interpretation of spinal MRI, correlating imaging findings with clinical symptoms, with reporting for medical-legal cases.",
            conditions: [],
          },
        ],
      },
    ],
    referral: {
      title: "Referrals to specialists",
      body: "We work with specialists to make sure you get a proper referral for your injuries — including prompt referrals for MRI when your symptoms call for it.",
    },
    cta: {
      heading: "Struggling with pain or recovering from an accident?",
      body: "Schedule an appointment and we will help you find a path to relief.",
      button: "Schedule an Appointment",
    },
  },

  autoAccidents: {
    metaTitle: "Auto Accident Chiropractor in Clark, NJ | Clark Spine",
    metaDescription:
      "Chiropractic care and documentation for motor vehicle accident injuries in Clark, NJ — from the first visit through case resolution.",
    heroEyebrow: "Auto Accident Injury Care",
    heroTitle: "Auto accident chiropractic care in Clark, NJ",
    heroSubtitle:
      "Chiropractic treatment and thorough medical-legal documentation — from the first visit through case resolution.",
    urgency: {
      heading: "Why prompt care matters",
      subtitle:
        "Symptoms after a collision can be delayed. An early evaluation supports both your health and any insurance or legal claim.",
      items: [
        {
          icon: "clock",
          title: "Symptoms are often delayed",
          body: "Adrenaline and inflammation can mask injury pain for days. A clinical evaluation helps identify injuries that are not yet obvious.",
        },
        {
          icon: "document",
          title: "Documentation starts early",
          body: "A prompt medical record helps establish the connection between the accident and your injuries.",
        },
        {
          icon: "recovery",
          title: "Earlier care supports recovery",
          body: "Addressing spinal injuries early can reduce the likelihood of long-term problems.",
        },
      ],
    },
    injuries: {
      heading: "Common auto accident injuries",
      subtitle:
        "We evaluate and treat a range of injuries that follow motor vehicle accidents.",
      items: [
        {
          icon: "whiplash",
          title: "Whiplash (WAD)",
          body: "Cervical acceleration–deceleration injury — the most common auto accident injury.",
        },
        {
          icon: "disc",
          title: "Disc herniation",
          body: "Traumatic disc herniation in the cervical or lumbar spine from impact forces.",
        },
        {
          icon: "softtissue",
          title: "Soft-tissue injuries",
          body: "Muscle, ligament, and tendon injuries throughout the spine and extremities.",
        },
        {
          icon: "nerve",
          title: "Radiculopathy",
          body: "Nerve-root compression causing radiating pain, numbness, or weakness.",
        },
        {
          icon: "headache",
          title: "Post-concussion headaches",
          body: "Head and neck-related pain following head trauma or sudden deceleration.",
        },
        {
          icon: "spine",
          title: "Spinal subluxations",
          body: "Vertebral misalignments affecting joint motion following trauma.",
        },
        {
          icon: "orthopedic",
          title: "Orthopedic injuries",
          body: "Injuries to the knees, shoulders, arms, hands, and feet from impact or bracing during a collision.",
        },
        {
          icon: "concussion",
          title: "Concussion",
          body: "A concussion from a blow to the head or a sudden jolt can be a traumatic brain injury (TBI) or a mild traumatic brain injury (mTBI). We evaluate head and neck injuries and refer you to the appropriate specialist when necessary.",
        },
        {
          icon: "anxiety",
          title: "Post-accident anxiety",
          body: "Stress and anxiety after a collision are common. We take them into account and refer you for support when appropriate.",
        },
      ],
    },
    process: {
      heading: "What to expect as an accident patient",
      steps: [
        {
          title: "Prompt scheduling",
          body: "Call and we will see you as soon as possible — often the same or next day.",
        },
        {
          title: "Comprehensive evaluation",
          body: "A full orthopedic and neurological exam, including on-site X-rays when clinically indicated.",
        },
        {
          title: "Diagnosis & treatment plan",
          body: "An accurate diagnosis and a focused care plan tailored to your injuries — with prompt MRI and specialist referrals when needed.",
        },
        {
          title: "Documentation throughout",
          body: "Thorough medical records and reports for your insurer, attorney, or referring physician.",
        },
      ],
    },
    prepare: {
      heading: "Preparing for your first visit after an accident",
      subtitle: "A few practical steps help the office get started with your evaluation.",
      items: [
        {
          title: "Bring your ID, insurance card, and imaging",
          body: "Please bring a valid photo ID, your insurance card, and any imaging (X-ray, MRI) films or reports related to your injury.",
          linkLabel: "See what to bring to your appointment",
        },
        {
          title: "Complete your patient forms online",
          body: "Fill out the office’s patient intake paperwork online before you arrive.",
          linkLabel: "Complete your patient forms",
        },
        {
          title: "Review your coverage",
          body: "The practice works with personal injury cases. Coverage, benefits, and patient responsibility vary by plan, so confirm your coverage before treatment.",
          linkLabel: "Insurance and payment options",
        },
      ],
      confirm:
        "Every accident case is different. Call the office at {phone} before your first appointment to confirm what the office needs for your specific case.",
    },
    legal: {
      heading: "Documentation for your case",
      body: "The practice has served auto accident patients and the New Jersey legal community for over three decades, and understands what insurers, attorneys, and referring physicians need from a treating provider.",
      items: [
        "Initial injury evaluation reports",
        "Narrative medical reports",
        "MRI interpretation and age-dating reports",
        "Expert witness and courtroom testimony",
        "Progress and final status reports",
      ],
      credentialsLink: "Dr. Garabo’s trauma and imaging training",
    },
    cta: {
      heading: "Involved in an accident?",
      body: "Schedule an appointment for a prompt evaluation.",
      button: "Schedule an Appointment",
    },
  },

  // Patient Center: a visit-preparation hub. Scheduling and patient forms are
  // provided by Aloha (see /schedule and /patient-forms); insurance content is
  // preserved from the practice's carrier list. See UNVERIFIED.md.
  patientCenter: {
    metaTitle: "Patient Center",
    metaDescription:
      "Prepare for your visit to Clark Spine and Pain Relief: schedule an appointment, complete your patient forms online, and review what to bring and insurance information.",
    heroEyebrow: "Patient Center",
    heroTitle: "Prepare for your visit",
    heroSubtitle:
      "Schedule your appointment, complete your patient forms online, and find what you need to know before you arrive.",

    actions: {
      eyebrow: "Before Your Visit",
      heading: "Two steps to get ready",
      schedule: {
        title: "Schedule an appointment",
        body: "Choose an appointment time online, or call the office and our team will help you.",
        button: "Schedule an Appointment",
      },
      forms: {
        title: "Complete your patient forms",
        body: "Fill out the office’s patient intake paperwork online before you arrive.",
        button: "Complete Patient Forms",
      },
    },

    bring: {
      eyebrow: "What to Bring",
      heading: "Bring these to your appointment",
      body: "After completing your patient forms online, please bring:",
      items: [
        "A valid photo ID",
        "Your insurance card",
        "Any imaging (X-ray, MRI) films or reports related to your condition",
      ],
    },

    insurance: {
      eyebrow: "Insurance Information",
      heading: "Understanding your coverage",
      intro:
        "Clark Spine and Pain Relief accepts Medicare, UnitedHealthcare, Horizon Blue Cross Blue Shield of New Jersey (including OMNIA plans), Hackensack Meridian Health Inner Circle plans, Aetna, and Aetna Medicare. Coverage, benefits, referrals, deductibles, copayments, and patient responsibility vary by plan.",
      intro2:
        "We also work with personal injury cases and offer payment options for uninsured or underinsured patients. Contact your insurance provider or our office before treatment to confirm your individual benefits and coverage.",
      plansLabel: "Insurance Plans & Networks",
      optionsLabel: "Additional Coverage & Payment Options",
      verifyNote:
        "Insurance participation and benefits can vary by individual plan. Please contact your insurance provider or our office to confirm coverage before your appointment.",
      // Pairs by id (and order) with src/data/insurance.ts. Plans/networks first,
      // then additional coverage & payment options. Names preserved from the
      // practice's current carrier list (Dr. Garabo, Dec 2026), plus Payment Plans.
      // Retired entries are archived in src/data/insurance.ts.
      providers: [
        { id: "medicare", name: "Medicare", note: "" },
        { id: "unitedhealthcare", name: "UnitedHealthcare", note: "" },
        {
          id: "horizon-bcbs-nj",
          name: "Horizon BC/BS NJ / OMNIA",
          note: "Tier 1 Provider",
        },
        { id: "hackensack-meridian", name: "Hackensack Meridian", note: "Inner Circle" },
        { id: "aetna", name: "Aetna", note: "" },
        { id: "aetna-medicare", name: "Aetna Medicare", note: "" },
        { id: "personal-injury", name: "Personal Injury Cases", note: "" },
        { id: "uninsured", name: "Uninsured & Underinsured Patients", note: "" },
        { id: "payment-plans", name: "Payment Plans", note: "" },
      ],
    },

    faq: {
      eyebrow: "FAQs",
      heading: "Common questions",
      items: [
        {
          question: "What should I bring to my first appointment?",
          answer:
            "Please complete your patient forms online before your visit, then bring a valid photo ID, your insurance card, and any imaging (X-ray, MRI) films or reports related to your condition.",
        },
        {
          question: "Do you accept my insurance?",
          answer:
            "We accept Medicare, UnitedHealthcare, Aetna, and Aetna Medicare. We are a Tier 1 provider for Horizon BC/BS of NJ, including OMNIA plans, and an “Inner Circle” provider for Hackensack Meridian employees. Plan participation and individual benefits can vary, so call us at (908) 497-9440 to verify your specific plan.",
        },
        {
          question: "How long are treatment plans?",
          answer:
            "We advocate for short-term, focused treatment plans designed to get you relief and correction as efficiently as possible. How long care lasts and how quickly you progress depend on your condition and how you respond to treatment; after your examination, we explain what to expect.",
        },
        {
          question: "How do I complete my patient forms?",
          answer:
            "Open the Patient Forms page on this website and complete the office’s patient intake paperwork online before your appointment. If you have trouble with the form, call the office at (908) 497-9440.",
        },
        {
          question: "Can I complete the forms on my phone?",
          answer:
            "Yes. The patient forms open in your web browser, so you can complete them on a phone, tablet, or computer.",
        },
      ],
    },

    cta: {
      heading: "Need help before your visit?",
      body: "Contact the office with questions about scheduling, patient forms, insurance, or preparing for your appointment.",
      contactButton: "Contact the Office",
      appointmentButton: "Schedule an Appointment",
    },
  },

  contact: {
    metaTitle: "Contact",
    metaDescription:
      "Contact Clark Spine and Pain Relief in Clark, New Jersey. Call (908) 497-9440, send us a message, or schedule an appointment online.",
    heroEyebrow: "Contact",
    heroTitle: "Visit or contact our office",
    heroSubtitle:
      "Have a question, need directions, or want to schedule an appointment? Contact Clark Spine and Pain Relief and our team will be happy to assist you.",
    methods: {
      eyebrow: "Get in Touch",
      heading: "How can we help?",
      description: "Reach the office the way that works best for you.",
      call: {
        title: "Call the office",
        body: "Talk with our team about appointments, insurance, or your visit.",
      },
      schedule: {
        title: "Schedule online",
        body: "Choose an appointment time with our online scheduler.",
        action: "Schedule an appointment",
      },
      message: {
        title: "Send a message",
        body: "Send the office a question and our team will follow up.",
        action: "Write to us",
      },
    },
    visit: {
      eyebrow: "Visit Us",
      heading: "Visit the office",
      description:
        "Our office is in Marcus Plaza on Westfield Avenue in Clark, New Jersey.",
    },
    hoursHeading: "Office hours",
    hoursNote:
      "Tuesday, Thursday, and Saturday visits are by appointment only — please call to schedule. Call to confirm holiday hours or same-day availability.",
    phoneLabel: "Phone",
    faxLabel: "Fax",
    addressLabel: "Address",
    directions: "Get directions",
    location: {
      mapTitle: "Map showing Clark Spine and Pain Relief in Clark, New Jersey",
    },
    findingHeading: "Finding our office",
    findingIntro:
      "Use these photos to identify the plaza and office entrance when you arrive.",
    buildingLabel: "Marcus Plaza",
    doorLabel: "Office entrance",
    buildingHint: "Look for the plaza sign beside the walkway.",
    doorHint: "Enter through the door marked Garabo Chiropractic.",
    parkingNote: "Additional parking is available behind the building.",
    buildingImageAlt:
      "Marcus Plaza sign and walkway leading to Clark Spine and Pain Relief",
    doorImageAlt: "Entrance door to the Clark Spine and Pain Relief office",
    buildingCaption: "Look for the Marcus Plaza entrance",
    doorCaption: "Office entrance",
    openPhoto: "Open photo",
    lightbox: {
      previous: "Previous image",
      next: "Next image",
      close: "Close image viewer",
      counter: "Image {current} of {total}",
      dialogLabel: "Office location photos",
    },
    chatNote:
      "You can also send the office a message using the chat button on this website. A team member follows up by text message.",
  },

  contactForm: {
    heading: "Send us a message",
    eyebrow: "Write to Us",
    callHint: "Prefer to talk with someone?",
    intro:
      "Questions about our services, insurance, or your visit? Send the office a message and our team will follow up.",
    scheduleHint: "Want to book a visit?",
    scheduleLink: "Schedule an appointment online",
    emergencyNotice:
      "Do not use this form for medical emergencies or to share sensitive medical details. If this is an emergency, call 911. Submitting this form does not create a doctor–patient relationship.",
    form: {
      requiredHint: "Required fields are marked with an asterisk (*).",
      optional: "optional",
      firstName: "First name",
      lastName: "Last name",
      email: "Email address",
      phone: "Phone number",
      subject: "Subject",
      message: "Message",
      messageHint: "Please tell us briefly how we can help.",
      submit: "Send message",
      submitting: "Sending…",
      privacyNote: "We use your information only to respond to your message.",
      turnstileLabel: "Security verification",
      unavailableTitle: "Online messages are temporarily unavailable",
      unavailableBody:
        "Please call the office at {phone} during office hours. You can also schedule an appointment online.",
      errorSummaryTitle: "Please review the form",
      errors: {
        required: "This field is required.",
        invalidName: "Please enter a valid name (letters, spaces, hyphens, apostrophes).",
        invalidEmail: "Please enter a valid email address.",
        phoneRequired: "Phone number is required.",
        phoneLength: "Enter a valid 10-digit phone number.",
        phoneInvalid: "Phone number can contain digits only.",
        tooLong: "This value is too long.",
        messageTooShort: "Please enter at least 10 characters.",
        captcha: "Please complete the security verification.",
        verificationUnavailable:
          "The security verification could not load. Please refresh the page and try again, or call the office at {phone}.",
        rateLimit: "Please wait {seconds} seconds before trying again.",
        server: "Something went wrong on our end. Please try again or call us.",
        network:
          "We couldn’t reach the server. Please check your connection and try again.",
        unavailable:
          "Online messages are temporarily unavailable. Please try again later, or call the office at {phone}.",
        inProgress:
          "Your message is already being sent. Please wait a moment before trying again.",
      },
    },
    success: {
      title: "Thank you — your message was submitted",
      body: "Our team will follow up with you. You may also receive a confirmation email.",
      sendAnother: "Send another message",
    },
  },

  schedule: {
    metaTitle: "Schedule an Appointment",
    metaDescription:
      "Schedule an appointment with Clark Spine and Pain Relief in Clark, New Jersey online, or call (908) 497-9440.",
    heroEyebrow: "Online Scheduling",
    heroTitle: "Schedule an appointment",
    heroSubtitle:
      "Choose an appointment time online, or call the office and our team will help you.",
    emergencyNotice:
      "Do not use online scheduling for medical emergencies. If this is an emergency, call 911 or go to the nearest emergency room.",
    // Shown only where non-empty (Spanish): the scheduler displays in English.
    languageNote: "",
    phoneHeading: "Prefer to call?",
    phoneBody:
      "Call the office to schedule by phone or if you need help with online scheduling.",
    noscript:
      "Online scheduling requires JavaScript. Please enable JavaScript or call the office to schedule your appointment.",
    embed: {
      region: "Online appointment scheduler",
      loading: "Loading the online scheduler…",
      failedTitle: "The online scheduler could not be loaded",
      failedBody:
        "Please try again later, or call the office to schedule your appointment.",
      call: "Call",
    },
  },

  patientForms: {
    metaTitle: "Patient Forms",
    metaDescription:
      "Complete your patient intake forms for Clark Spine and Pain Relief online before your visit.",
    heroEyebrow: "Patient Center",
    heroTitle: "Patient forms",
    heroSubtitle:
      "Complete the office’s patient intake paperwork online before your appointment.",
    // Shown only where non-empty (Spanish): the intake form displays in English.
    languageNote: "",
    phoneHeading: "Need help with your forms?",
    phoneBody: "Call the office if you have questions or trouble completing the form.",
    noscript:
      "The online patient form requires JavaScript. Please enable JavaScript or call the office for help with your paperwork.",
    embed: {
      region: "Online patient intake form",
      loading: "Loading the patient intake form…",
      failedTitle: "The patient intake form could not be loaded",
      failedBody:
        "Please try again later, or call the office for help with your paperwork.",
      call: "Call",
    },
  },

  privacy: {
    navLabel: "Privacy Policy",
    metaTitle: "Privacy Policy",
    metaDescription:
      "How Clark Spine and Pain Relief handles information you provide through this website, its contact form, and its scheduling, patient form, and chat tools.",
    title: "Privacy Policy",
    lastUpdatedLabel: "Status",
    lastUpdated:
      "Draft pending practice approval. An effective date will be added once the policy is approved.",
    intro:
      "This Privacy Policy explains how Clark Spine and Pain Relief handles information you provide through this website. It applies to this website only and is not a substitute for the practice's Notice of Privacy Practices provided to patients.",
    sections: [
      {
        heading: "Information we collect",
        body: [
          "When you use the contact form on this website, we collect the information you choose to submit: your name, email address, phone number, a subject, and your message.",
          "This website does not receive or store the information you enter into the scheduling, patient form, or chat tools described below.",
          "When you visit this website, our hosting provider collects anonymous usage statistics, as described under “Website analytics” below.",
          "Please do not share sensitive medical information or details of a medical emergency through the contact form or the website chat.",
        ],
      },
      {
        heading: "Online scheduling, patient forms, and chat",
        body: [
          "Online appointment scheduling, the online patient intake form, and the website chat are provided by Aloha (Review Wave), a third-party service used by the practice. Information you enter in these tools is sent to that provider for the practice.",
          "The provider’s own terms and privacy policy also apply to information you enter in these tools. These tools may store limited information in your browser, for example to keep your place in the scheduler.",
          "If you send a message through the chat, the office may follow up with you by text message.",
        ],
      },
      {
        heading: "How we use your information",
        body: [
          "We use contact form messages only to respond to you. The practice uses the information you provide through the scheduling, patient form, and chat tools to schedule appointments, prepare for your visit, and respond to your questions.",
          "We do not sell your information, and we do not use it for advertising.",
        ],
      },
      {
        heading: "Contact form service providers",
        body: [
          "We use trusted third-party services to operate the contact form: an email delivery provider to send your message to the office, a security service to help prevent automated abuse, and a rate-limiting service to protect the form. These providers process limited technical information on our behalf.",
        ],
      },
      {
        heading: "Website analytics",
        body: [
          "This website uses Vercel Web Analytics and Vercel Speed Insights, provided by our hosting provider, to understand how the website is used and how quickly its pages load.",
          "These services collect aggregated information such as the pages viewed, the website that referred you, the country you visit from, your type of device, browser, and operating system, and page loading times. They do not use cookies and are not used to identify you personally.",
          "They do not record what you type into the contact form or into the scheduling, patient form, or chat tools.",
        ],
      },
      {
        heading: "Data retention",
        body: [
          "Contact form messages are retained by the office only as long as needed to respond to and manage your request.",
        ],
      },
      {
        heading: "Contact",
        body: [
          "For questions about this policy or about information you provided through this website, please call the office at (908) 497-9440 or email office@clarkspine.com.",
        ],
      },
    ],
  },

  notFound: {
    title: "Page not found",
    body: "Sorry, we couldn’t find the page you were looking for.",
    cta: "Go to the homepage",
    help: "Need help? Call the office at {phone}, or visit one of these pages:",
    linksLabel: "Helpful pages",
  },
};

export default en;
