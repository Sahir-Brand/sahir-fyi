/* Site directory and "On this page" side panels.
   Wide screens: floating widgets in the empty margins. Drag one by its title bar and it snaps
   to the nearest safe spot; Hide shrinks it to a pill. The layout is remembered.
   Laptops: slim edge tabs that slide out. Phones: "Site directory" in the menu only.
   To add a page or post, add one line to DIRECTORY below. */
(function () {
  "use strict";

  /* ---- The list. Newest news first. ------------------------------------- */
  var DIRECTORY = [
    { group: "Pages", items: [
      ["Home", "index.html"], ["About", "about.html"], ["Portfolio", "portfolio.html"],
      ["Projects", "projects.html"], ["News", "news.html"], ["CV", "cv.html"],
      ["Contact", "contact.html"], ["Brand guidelines", "brand/index.html"]
    ] },
    { group: "Portfolio case studies", items: [
      ["A no-code CAD to VR workflow", "portfolio.html#case-01"],
      ["A three-phase study of VR process transformation", "portfolio.html#case-02"],
      ["Can engineers learn to author XR?", "portfolio.html#case-03"],
      ["Replication at a second plant", "portfolio.html#case-04"],
      ["Mixed reality at full scale", "portfolio.html#case-05"],
      ["Build versus buy", "portfolio.html#case-06"]
    ] },
    { group: "Templates", items: [
      ["SUVR, single user VR", "template-suvr.html"], ["SUMR, single user MR", "template-sumr.html"],
      ["Stylus XR, VR and MR with a stylus", "template-stylus-xr.html"], ["MUVR, multi user VR", "template-muvr.html"],
      ["MUMR, multi user MR (next)", "template-mumr.html"]
    ] },
    { group: "Projects", items: [
      ["A multi-user XR broadcast studio", "projects.html#broadcast-studio"],
      ["Two people in one volumetric scene", "projects.html#volumetric"],
      ["Space Apps in the midlands", "projects.html#hackathlone"],
      ["Four years of the XR market", "projects.html#xr-landscape"]
    ] },
    { group: "News", years: [
      ["2026", [["XR sensing technologies", "news-xr-sensing.html"], ["How AI runs my personal brand", "news-ai-personal-brand.html"], ["CASSINI Hackathon in Dublin", "news-cassini-dublin-2026.html"], ["XR Device Explorer Gen 2", "news-xr-device-explorer-gen2.html"], ["HackAthlone 2026", "news-hackathlone-2026.html"]]],
      ["2025", [["Building a no-code tool with engineers", "news-bsci-workshops.html"], ["The sentence that rewrote my thesis", "news-transfer-viva.html"],
        ["HackAthlone 2025", "news-hackathlone-2025.html"], ["Four months in a virtual newsroom", "news-transmixr.html"],
        ["First full paper, and Rio", "news-imx-rio.html"], ["Stylus XR at EduXR", "news-eduxr-2025.html"],
        ["TUS Engineering Expo", "news-tus-engineering-expo.html"], ["A stylus to Stellenbosch", "news-mmsys-stellenbosch.html"]]],
      ["2024", [["HackAthlone 2024", "news-hackathlone-2024.html"], ["Experiment One", "news-design-review-study.html"],
        ["Comics and medicine at TUS", "news-graphic-medicine-2024.html"], ["A cleanroom in mixed reality", "news-cleanroom-mr.html"],
        ["Three kinds of digital twin", "news-dmi-digital-twins.html"]]],
      ["2023", [["What deedu was", "news-deedu.html"], ["An industry award", "news-itag-award.html"], ["See through or passthrough", "news-see-through-vs-passthrough.html"],
        ["HackAthlone 2023", "news-hackathlone-2023.html"], ["A factory in seven and a half minutes", "news-factory-in-vr.html"],
        ["The thirty minute rule", "news-thirty-minute-rule.html"], ["XR Device Explorer Gen 1", "news-xr-device-explorer.html"]]],
      ["2022", [["My first conference", "news-confirm-2022.html"], ["A year before day one", "news-starting-the-phd.html"]]],
      ["2021", [["Space Apps comes to Ireland", "news-spaceapps-limerick-2021.html"]]],
      ["2020", [["The dream job I didn’t get", "news-dream-job.html"], ["Live at the 3D Printing Expo", "news-3d-printing-expo-2020.html"]]],
      ["2019", [["A year at Trinity", "news-year-at-trinity.html"]]],
      ["2018", [["From IT to data science", "news-it-to-data-science.html"]]],
      ["2016", [["A winter at Lattice", "news-lattice-internship.html"]]],
      ["2015", [["E-Stick at the diabetes hackathon", "news-e-stick.html"], ["Sixteen models, free to print", "news-thingiverse-models.html"], ["Go Home Lenny", "news-go-home-lenny.html"]]]
    ] }
  ];

  /* ---- Glossary. A term shows in the panel only when its pattern appears on the page.
     Each entry: term, pattern, plain meaning, then optionally a source link and its kind
     (Wikipedia for common terms, the original paper for research methods), or a page on this site. */
  var W = "https://en.wikipedia.org/wiki/", WP = "Wikipedia", OP = "Original paper", DOC = "Official docs";
  var GLOSSARY = [
    { t: "360 camera", re: /\b360\b/, d: "A camera that films in every direction at once, so a whole room can be reviewed later from any angle.", u: W + "Omnidirectional_camera", s: WP },
    { t: "Assembly", re: /\bassembl(y|ies)\b/i, d: "A CAD model built from many parts placed together, such as one machine or a whole facility.", u: W + "Assembly_modelling", s: WP },
    { t: "Attrition", re: /attrition/i, d: "People who sign up for a study but do not finish it. Reporting them is part of an honest result.", u: W + "Attrition_(research)", s: WP },
    { t: "Augmented reality (AR)", re: /\bAR\b|augmented reality/i, d: "Virtual content laid over your view of the real world, on a phone or on see through glasses.", u: W + "Augmented_reality", s: WP },
    { t: "Batch count", re: /batch count/i, d: "How many separate drawing jobs the computer hands the graphics chip for each frame. Fewer means smoother." },
    { t: "BFI-2-S", re: /BFI-2-S/, d: "A short personality questionnaire based on the Big Five traits (Soto and John, 2017).", u: "https://doi.org/10.1016/j.jrp.2017.02.004", s: OP },
    { t: "CAD", re: /\bCAD\b/, d: "Computer aided design: the exact 3D models engineers make of parts and machines. At the partner these come from SolidWorks.", u: W + "Computer-aided_design", s: WP },
    { t: "Co-creation", re: /co-creat|co-design/i, d: "Building a tool with the people who will use it: their requirements come first, and features are added after watching real sessions.", u: W + "Participatory_design", s: WP },
    { t: "Community of practice", re: /community of practice/i, d: "A group who learn a craft together by doing it, with newcomers learning from those further along (Lave and Wenger, 1991).", u: "https://doi.org/10.1017/CBO9780511815355", s: "Original book" },
    { t: "Containerised project", re: /containeri[sz]ed/i, d: "A self contained project with everything it needs already inside, so it can be copied and opened on another computer." },
    { t: "Critical incident technique", re: /critical incident/i, d: "A way of finding the moments that clearly helped or hindered a task, then studying what caused them (Flanagan, 1954).", u: "https://doi.org/10.1037/h0061470", s: OP },
    { t: "CSV", re: /\bCSV\b/, d: "A plain spreadsheet file, one row per moment, with values separated by commas.", u: W + "Comma-separated_values", s: WP },
    { t: "Cybersickness", re: /cybersickness/i, d: "Nausea or discomfort some people feel in a headset, often when what they see moves differently from what their body feels.", u: W + "Virtual_reality_sickness", s: WP },
    { t: "Decimation", re: /decimat/i, d: "Cutting the number of triangles in a model so a headset can draw it smoothly, while keeping the shape faithful enough to trust.", u: W + "Level_of_detail_(computer_graphics)", s: WP },
    { t: "Degrees of freedom", re: /degrees? of freedom|constrained part/i, d: "The ways an object can move: sliding along, or turning around, up to three directions. Constraining a part lets a drawer only slide, or a door only swing.", u: W + "Six_degrees_of_freedom", s: WP },
    { t: "Delphi round", re: /Delphi/, d: "A way of reaching agreement: a group rates statements, sees how the others rated them, then rates again.", u: W + "Delphi_method", s: WP },
    { t: "Digital twin", re: /digital twin/i, d: "A virtual model of a real machine, line or site, kept in step with the real one through data.", u: W + "Digital_twin", s: WP },
    { t: "Ethics approval", re: /ethics/i, d: "Permission from a research ethics committee before a study starts, covering consent, privacy and how the data is kept.", u: W + "Research_ethics", s: WP },
    { t: "Extended reality (XR)", re: /\bXR\b|extended reality/i, d: "The umbrella term for virtual, augmented and mixed reality.", u: W + "Extended_reality", s: WP },
    { t: "Focus group", re: /focus group/i, d: "A guided group discussion on one topic, used to hear how people think and where they disagree.", u: W + "Focus_group", s: WP },
    { t: "Frame rate (FPS)", re: /\bFPS\b|frames per second|frame rate/i, d: "How many pictures a headset shows each second. A low frame rate can make a headset uncomfortable, so the templates check for 70 or above.", u: W + "Frame_rate", s: WP },
    { t: "Generalisability", re: /generalis/i, d: "Whether a result found in one place holds somewhere else. The second site study tested exactly that.", u: W + "External_validity", s: WP },
    { t: "Hackathon", re: /hackathon/i, d: "An event where teams build a working prototype in a short time, usually a weekend.", u: W + "Hackathon", s: WP },
    { t: "Hand tracking", re: /hand tracking|finger/i, d: "The headset's cameras follow your hands and fingers, so you can grab and point without controllers.", u: W + "Finger_tracking", s: WP },
    { t: "HoloLens 2", re: /HoloLens/, d: "Microsoft's see through mixed reality headset.", u: "https://learn.microsoft.com/en-us/hololens/", s: DOC },
    { t: "IMX", re: /\bIMX\b/, d: "The ACM International Conference on Interactive Media Experiences.", u: "https://imx.acm.org/2025/", s: "Conference site" },
    { t: "Intellectual property (IP)", re: /\bIP\b|intellectual property/i, d: "Designs and ideas a company owns. It is why partner equipment is redrawn rather than shown on this site.", u: W + "Intellectual_property", s: WP },
    { t: "Interoperability", re: /interoperab/i, d: "Whether different tools keep working together. Here, any Unity, toolkit or Meta update could break the chain from CAD to headset.", u: W + "Interoperability", s: WP },
    { t: "Learnability", re: /learnab/i, d: "How quickly someone new can learn to use a tool well.", u: W + "Learnability", s: WP },
    { t: "Link", re: /\bLink\b/, d: "Meta's cable or wireless connection that lets a Quest headset run an app from a PC.", u: "https://www.meta.com/help/quest/articles/headsets-and-accessories/oculus-link/", s: DOC },
    { t: "Locomotion and teleport", re: /locomotion|teleport/i, d: "How you move through a virtual space bigger than your room: walking, gliding with a thumbstick, or pointing and jumping to a spot." },
    { t: "Mesh and triangles", re: /\bmesh\b|triangle|polygon/i, d: "Headsets draw 3D models as thousands of small flat triangles, called a mesh. More triangles means more detail, and more work for the headset.", u: W + "Polygon_mesh", s: WP },
    { t: "Meta Quest", re: /\bQuest\b/, d: "Meta's headsets. They can run apps on their own or from a PC, and the Quest Pro and Quest 3 can show the real room in colour.", u: W + "Meta_Quest", s: WP },
    { t: "Meta XR SDK", re: /Meta XR SDK|Meta SDK/, d: "Meta's toolkit for building Quest apps. It provides passthrough and the ready made interaction building blocks used in SUMR and Stylus XR.", u: "https://developers.meta.com/horizon/develop/unity", s: DOC },
    { t: "Mixed methods", re: /mixed[ -]method/i, d: "A study that combines numbers, like questionnaires and logs, with words, like interviews, to answer one question.", u: W + "Multimethodology", s: WP },
    { t: "Mixed reality (MR)", re: /\bMR\b|mixed reality/i, d: "Virtual objects anchored in the real room, which you can still see around them.", u: W + "Mixed_reality", s: WP },
    { t: "MMSys", re: /MMSys/, d: "The ACM Multimedia Systems Conference.", u: "https://2025.acmmmsys.org/", s: "Conference site" },
    { t: "MUMR", re: /MUMR/, d: "Multi user mixed reality: several people in headsets sharing one CAD model in the real room. The next template to investigate.", p: "template-mumr.html" },
    { t: "MUVR", re: /MUVR/, d: "Multi user VR: the template that puts two or more people in the same CAD model, each with their own view.", p: "template-muvr.html" },
    { t: "NDI", re: /\bNDI\b/, d: "A way to send live video and sound between computers over an ordinary network, common in TV studios.", u: W + "Network_Device_Interface", s: WP },
    { t: "No-code", re: /no[ -]code/i, d: "Building something without writing code. The engineer follows an instruction set and picks ready made building blocks instead.", u: W + "No-code_development_platform", s: WP },
    { t: "OBS", re: /\bOBS\b/, d: "Free software for recording and live streaming video.", u: W + "OBS_Studio", s: WP },
    { t: "Ontology", re: /ontology/i, d: "A structured map of the ideas in a field and how they relate to each other.", u: W + "Ontology_(information_science)", s: WP },
    { t: "OpenXR", re: /OpenXR/, d: "An open standard that lets one XR app work on headsets from different makers.", u: "https://www.khronos.org/openxr/", s: DOC },
    { t: "Passthrough", re: /passthrough/i, d: "Cameras on the front of a closed headset film the room and show it on the screens inside, with virtual content mixed in.", u: "https://www.meta.com/help/quest/articles/in-vr-experiences/oculus-features/passthrough/", s: DOC },
    { t: "Pixyz and Asset Transformer", re: /Pixyz|Asset Transformer/, d: "Tools that bring CAD into Unity and turn it into a mesh, keeping the SolidWorks part structure and part numbers.", u: "https://www.pixyz-software.com/", s: DOC },
    { t: "Prefab", re: /prefab/i, d: "A Unity term for a saved, reusable object. The CAD is imported once, then turned into a prefab that can be dropped into a scene.", u: "https://docs.unity3d.com/Manual/Prefabs.html", s: DOC },
    { t: "Quality of experience (QoE)", re: /\bQoE\b|quality of experience/i, d: "How annoyed or delighted a person is with a technology, measured by asking them or by watching signals like heart rate.", u: W + "Quality_of_experience", s: WP },
    { t: "Reflexive thematic analysis", re: /thematic analysis/i, d: "A way of finding shared patterns of meaning across interviews, where the researcher's own reading is openly part of the method (Braun and Clarke).", u: "https://doi.org/10.1080/2159676X.2019.1628806", s: OP },
    { t: "Remote rendering", re: /remote rendering/i, d: "Drawing a model on a powerful computer and streaming the picture to the headset, instead of shrinking the model to fit the headset." },
    { t: "SDK", re: /\bSDK\b/, d: "Software development kit: the tools a company provides so developers can build for its devices.", u: W + "Software_development_kit", s: WP },
    { t: "See through headset", re: /see[ -]through/i, d: "A headset with clear lenses, like the HoloLens 2. You see the room with your own eyes, and a display in the lens adds the model on top.", u: W + "Optical_head-mounted_display", s: WP },
    { t: "SIM-TLX", re: /SIM-TLX/, d: "A short questionnaire that measures how demanding a task felt, mentally and physically (Harris, Wilson and Vine, 2020).", u: "https://doi.org/10.1007/s10055-019-00422-9", s: OP },
    { t: "SolidWorks", re: /SolidWorks/, d: "The CAD software the partner's mechanical engineers use. Every template starts from a SolidWorks part or assembly.", u: W + "SolidWorks", s: WP },
    { t: "Standalone", re: /standalone/i, d: "An app that runs on the headset by itself, with no PC attached." },
    { t: "Stylus XR", re: /Stylus XR/, d: "The experimental template for drawing on CAD in 3D with a stylus, in VR or mixed reality.", p: "template-stylus-xr.html" },
    { t: "SUMR", re: /SUMR/, d: "Single user mixed reality: the template that puts CAD into the real room at full scale through passthrough.", p: "template-sumr.html" },
    { t: "Supervised and unsupervised", re: /unsupervised/i, d: "The two conditions in the capstone study: engineers first built a review with the researcher beside them, then on their own from revised instructions." },
    { t: "System Usability Scale (SUS)", re: /System Usability Scale|\bSUS\b/, d: "A ten question survey that gives a tool a usability score from 0 to 100 (Brooke, 1996).", u: "https://doi.org/10.1201/9781498710411-35", s: OP },
    { t: "SUVR", re: /SUVR/, d: "Single user VR: the first template, putting one engineer inside a full scale CAD model while the room watches on a screen.", p: "template-suvr.html" },
    { t: "Telemetry", re: /telemetry/i, d: "Data an app records about itself while someone uses it, such as where the headset and hands are, many times a second.", u: W + "Telemetry", s: WP },
    { t: "Template", re: /\btemplates?\b/i, d: "A ready made Unity project with the graphics, collisions and controls already set up, so an engineer only adds the CAD.", p: "portfolio.html#templates" },
    { t: "Total cost of ownership", re: /total cost of ownership/i, d: "Everything a tool costs over its life, including licences, hardware, support and staff time, not just the price.", u: W + "Total_cost_of_ownership", s: WP },
    { t: "Transfer viva", re: /transfer viva/i, d: "The examination partway through a PhD that decides whether the student moves onto the doctoral register." },
    { t: "Unity", re: /\bUnity\b/, d: "The game engine all four templates are built in.", u: W + "Unity_(game_engine)", s: WP },
    { t: "Usability", re: /usability/i, d: "How easily people can use a tool to do what they set out to do.", u: W + "Usability", s: WP },
    { t: "Virtual reality (VR)", re: /\bVR\b|virtual reality/i, d: "A headset shows a fully virtual world, and the real room is hidden.", u: W + "Virtual_reality", s: WP },
    { t: "Volumetric capture", re: /volumetric/i, d: "Filming a person with many cameras at once, so they can be placed in a virtual scene in moving 3D.", u: W + "Volumetric_capture", s: WP },
    { t: "WebSocket", re: /WebSocket/, d: "A live, two way connection between programs, so commands arrive the moment they are sent.", u: W + "WebSocket", s: WP },
    { t: "XR Interaction Toolkit", re: /XR Interaction Toolkit|\bXRI\b/, d: "Unity's building blocks for grabbing, poking, teleporting and other XR interactions, across headset makers.", u: "https://docs.unity3d.com/Packages/com.unity.xr.interaction.toolkit@latest", s: DOC }
  ];

  /* ---- Related: three hand picked links per page. Labels come from DIRECTORY. ---- */
  var C1 = "portfolio.html#case-01", C2 = "portfolio.html#case-02", C3 = "portfolio.html#case-03", C4 = "portfolio.html#case-04",
      C5 = "portfolio.html#case-05", C6 = "portfolio.html#case-06", HA = "projects.html#hackathlone", XL = "projects.html#xr-landscape";
  var RELATED = {
    "": ["portfolio.html", "template-sumr.html", "news-transfer-viva.html"],
    "404": ["index.html", "portfolio.html", "news.html"],
    "about": ["portfolio.html", "cv.html", "news-starting-the-phd.html"],
    "portfolio": ["template-suvr.html", "news-design-review-study.html", "news-transfer-viva.html"],
    "projects": ["news-transmixr.html", "news-hackathlone-2026.html", "news-xr-device-explorer-gen2.html"],
    "news": ["portfolio.html", "projects.html", "about.html"],
    "cv": ["portfolio.html", "about.html", "contact.html"],
    "contact": ["cv.html", "portfolio.html", "about.html"],
    "template-suvr": [C1, "news-factory-in-vr.html", "template-sumr.html"],
    "template-sumr": [C3, "news-cleanroom-mr.html", "news-see-through-vs-passthrough.html"],
    "template-stylus-xr": ["news-mmsys-stellenbosch.html", "news-eduxr-2025.html", C5],
    "template-mumr": ["template-muvr.html", "template-sumr.html", "contact.html"],
    "template-muvr": ["template-suvr.html", "template-sumr.html", "projects.html#broadcast-studio"],
    "news-dream-job": ["news-starting-the-phd.html", "cv.html", "about.html"],
    "news-3d-printing-expo-2020": ["news-tus-engineering-expo.html", "news-spaceapps-limerick-2021.html", "about.html"],
    "news-year-at-trinity": ["cv.html", "news-spaceapps-limerick-2021.html", "news-starting-the-phd.html"],
    "news-it-to-data-science": ["about.html", "cv.html", "news-starting-the-phd.html"],
    "news-deedu": ["news-hackathlone-2023.html", "news-starting-the-phd.html", "about.html"],
    "news-lattice-internship": ["cv.html", "portfolio.html", "news-it-to-data-science.html"],
    "news-e-stick": ["news-spaceapps-limerick-2021.html", "news-it-to-data-science.html", "cv.html"],
    "news-thingiverse-models": ["news-3d-printing-expo-2020.html", "news-it-to-data-science.html", "about.html"],
    "news-go-home-lenny": ["news-dream-job.html", "news-it-to-data-science.html", "about.html"],
    "news-starting-the-phd": ["news-confirm-2022.html", "news-thirty-minute-rule.html", "about.html"],
    "news-confirm-2022": ["news-starting-the-phd.html", "news-thirty-minute-rule.html", "news-xr-device-explorer.html"],
    "news-thirty-minute-rule": ["news-factory-in-vr.html", "template-suvr.html", C1],
    "news-xr-device-explorer": ["news-xr-device-explorer-gen2.html", "news-thirty-minute-rule.html", XL],
    "news-factory-in-vr": ["news-cleanroom-mr.html", "template-suvr.html", C1],
    "news-hackathlone-2023": ["news-hackathlone-2024.html", "news-spaceapps-limerick-2021.html", HA],
    "news-see-through-vs-passthrough": ["template-sumr.html", "news-cleanroom-mr.html", C5],
    "news-itag-award": [C1, "news-factory-in-vr.html", "template-suvr.html"],
    "news-dmi-digital-twins": [C6, "news-design-review-study.html", XL],
    "news-cleanroom-mr": [C5, "template-sumr.html", "news-factory-in-vr.html"],
    "news-graphic-medicine-2024": ["news-tus-engineering-expo.html", "news-eduxr-2025.html", "about.html"],
    "news-design-review-study": [C2, "news-imx-rio.html", "template-suvr.html"],
    "news-hackathlone-2024": ["news-hackathlone-2023.html", "news-hackathlone-2025.html", HA],
    "news-mmsys-stellenbosch": ["template-stylus-xr.html", "news-tus-engineering-expo.html", "news-imx-rio.html"],
    "news-tus-engineering-expo": ["news-mmsys-stellenbosch.html", "news-eduxr-2025.html", "template-stylus-xr.html"],
    "news-eduxr-2025": ["template-stylus-xr.html", "news-mmsys-stellenbosch.html", "news-tus-engineering-expo.html"],
    "news-imx-rio": ["news-design-review-study.html", C2, "news-mmsys-stellenbosch.html"],
    "news-transmixr": ["projects.html#broadcast-studio", "projects.html#volumetric", "template-muvr.html"],
    "news-hackathlone-2025": ["news-hackathlone-2026.html", "news-hackathlone-2024.html", HA],
    "news-transfer-viva": [C3, C4, "news-bsci-workshops.html"],
    "news-bsci-workshops": [C3, "template-sumr.html", "news-transfer-viva.html"],
    "news-hackathlone-2026": ["news-hackathlone-2025.html", "news-cassini-dublin-2026.html", HA],
    "news-ai-personal-brand": ["news-hackathlone-2026.html", "news-cassini-dublin-2026.html", HA],
    "news-cassini-dublin-2026": ["news-hackathlone-2026.html", "news-spaceapps-limerick-2021.html", HA],
    "news-xr-sensing": ["news-xr-device-explorer-gen2.html", C4, XL],
    "news-xr-device-explorer-gen2": ["news-xr-sensing.html", "news-xr-device-explorer.html", "news-see-through-vs-passthrough.html"],
    "news-spaceapps-limerick-2021": ["news-hackathlone-2023.html", "news-cassini-dublin-2026.html", HA]
  };

  /* ---- Papers that Cite offers, on any page that links to their DOI. ---------- */
  var PAPERS = [
    { key: "sharma2025imx", doi: "10.1145/3706370.3727860", year: 2025, pages: "30-48", short: "IMX 2025 paper",
      authors: [["Sharma", "Sahir"], ["Keighrey", "Conor"], ["Gilligan", "Shane"], ["Lardner", "James"], ["Murray", "Niall"]],
      title: "Transforming Design Reviews with XR: A No-Code Media Experience Creation Strategy for Manufacturing Design",
      book: "Proceedings of the 2025 ACM International Conference on Interactive Media Experiences", series: "IMX '25", place: "Niteroi, Brazil" },
    { key: "sharma2025mmsys", doi: "10.1145/3712676.3719265", year: 2025, pages: "322-327", short: "MMSys 2025 demo paper",
      authors: [["Sharma", "Sahir"], ["Keighrey", "Conor"], ["Lardner", "James"], ["Gilligan", "Shane"], ["Murray", "Niall"]],
      title: "No Code XR-CAx Experience Creation Workflows for Conducting Equipment Design Reviews",
      book: "Proceedings of the 16th ACM Multimedia Systems Conference", series: "MMSys '25", place: "Stellenbosch, South Africa" }
  ];
  var EMAIL = "sharma.sahir@gmail.com", CV = "/assets/docs/Sahir-Sharma-CV.pdf", SITE = "https://sahir.fyi";

  var main = document.getElementById("main");
  if (!main || document.querySelector(".sn-rail")) return;

  /* Styles live in their own file so each page only needs this one script. */
  var css = document.createElement("link");
  css.rel = "stylesheet"; css.href = "/assets/css/sitenav.css?v=20261206c";
  document.head.appendChild(css);

  function norm(p) {
    p = p.split("#")[0].split("?")[0].replace(/^\/+/, "").replace(/\.html$/, "").replace(/\/index$/, "/").replace(/\/$/, "");
    return p === "index" ? "" : p;
  }
  var here = norm(location.pathname);
  function mk(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function link(label, href) {
    var a = mk("a", "sn-link", label); a.href = "/" + href;
    if (href.indexOf("#") < 0 && norm(href) === here) { a.setAttribute("aria-current", "page"); a.classList.add("is-here"); }
    return a;
  }

  /* ---- Left: site directory --------------------------------------------- */
  function buildDirectory() {
    var box = mk("div", "sn-body");
    DIRECTORY.forEach(function (sec) {
      var h = mk("p", "sn-group", sec.group); box.appendChild(h);
      if (sec.items) {
        var ul = mk("ul", "sn-list");
        sec.items.forEach(function (it) { var li = mk("li"); li.appendChild(link(it[0], it[1])); ul.appendChild(li); });
        box.appendChild(ul);
      } else {
        var openYear = null;
        sec.years.forEach(function (y) { y[1].forEach(function (it) { if (norm(it[1]) === here) openYear = y[0]; }); });
        if (!openYear) openYear = sec.years[0][0] === "2027" && sec.years[1] ? sec.years[1][0] : sec.years[0][0];
        sec.years.forEach(function (y) {
          var d = mk("details", "sn-year"); if (y[0] === openYear) d.open = true;
          var s = mk("summary", null, y[0]); var n = mk("span", "sn-count", String(y[1].length)); s.appendChild(n); d.appendChild(s);
          var ul = mk("ul", "sn-list");
          y[1].forEach(function (it) { var li = mk("li"); li.appendChild(link(it[0], it[1])); ul.appendChild(li); });
          d.appendChild(ul); box.appendChild(d);
        });
      }
    });
    return box;
  }

  /* ---- Right: on this page ---------------------------------------------- */
  function slug(t) { return t.toLowerCase().replace(/&[a-z]+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60); }
  var heads = [];
  main.querySelectorAll("h2, details.case[id]").forEach(function (h) {
    if (h.closest(".xrv, .case-modal, [hidden]")) return;
    var label, target = h;
    if (h.tagName === "DETAILS") { var t = h.querySelector(".case__title"); if (!t) return; label = t.textContent.trim(); }
    else { if (h.closest("details.case")) return; label = h.textContent.trim(); }
    if (!label) return;
    if (!target.id) { var id = slug(label) || "section"; var k = id, i = 2; while (document.getElementById(k)) k = id + "-" + i++; target.id = k; }
    heads.push({ el: target, label: label });
  });

  var curHead = null;
  var progress = mk("div", "sn-progress"); var bar = mk("span"); progress.appendChild(bar);
  function buildContents() {
    var box = mk("div", "sn-pane");
    if (heads.length) {
      var ul = mk("ol", "sn-list sn-toc");
      heads.forEach(function (h) {
        var li = mk("li"); var a = mk("a", "sn-link", h.label); a.href = "#" + h.el.id;
        a.addEventListener("click", function () { if (h.el.tagName === "DETAILS") h.el.open = true; closeDrawers(); });
        h.a = a; li.appendChild(a); ul.appendChild(li);
      });
      box.appendChild(ul);
    } else box.appendChild(mk("p", "sn-empty", "This page is a single section."));
    var top = mk("a", "sn-top", "Back to top"); top.href = "#";
    top.addEventListener("click", function (e) { e.preventDefault(); closeDrawers(); window.scrollTo({ top: 0, behavior: "smooth" }); });
    box.appendChild(top);
    return box;
  }

  /* ---- Glossary: only the terms this page uses ---------------------------- */
  function buildGlossary() {
    var text = main.textContent, found = GLOSSARY.filter(function (g) { return g.re.test(text); });
    if (!found.length) return null;
    var box = mk("div", "sn-pane"), dl = mk("dl", "sn-gloss"), rows = [];
    var note = mk("p", "sn-note", found.length + (found.length === 1 ? " term" : " terms") + " used on this page, in plain words.");
    box.appendChild(note);
    if (found.length > 15) {
      var f = mk("input", "sn-filter"); f.type = "search"; f.placeholder = "Find a term"; f.setAttribute("aria-label", "Find a term in the glossary");
      f.addEventListener("input", function () {
        var q = f.value.trim().toLowerCase(), n = 0;
        rows.forEach(function (r) { var on = !q || r.key.indexOf(q) >= 0; r.dt.hidden = r.dd.hidden = !on; if (on) n++; });
        note.textContent = q ? n + (n === 1 ? " match" : " matches") : found.length + " terms used on this page, in plain words.";
      });
      box.appendChild(f);
    }
    found.forEach(function (g) {
      var dt = mk("dt", null, g.t), dd = mk("dd", null, g.d);
      var href = g.u || (g.p && norm(g.p) !== here ? "/" + g.p : null);
      if (href) {
        dd.appendChild(document.createTextNode(" "));
        var a = mk("a", "sn-more", g.u ? g.s : "See it on this site"); a.href = href;
        if (g.u) { a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", g.s + ": " + g.t + " (opens in a new tab)"); }
        dd.appendChild(a);
      }
      dl.appendChild(dt); dl.appendChild(dd);
      rows.push({ dt: dt, dd: dd, key: (g.t + " " + g.d).toLowerCase() });
    });
    box.appendChild(dl);
    return box;
  }

  /* ---- Related: three hand picked pages ---------------------------------- */
  var LABELS = {};
  DIRECTORY.forEach(function (sec) {
    var kind = { "Pages": "Page", "Portfolio case studies": "Case study", "Templates": "Template", "Projects": "Project" }[sec.group];
    (sec.items || []).forEach(function (it) { LABELS[it[1]] = [it[0], kind]; });
    (sec.years || []).forEach(function (y) { y[1].forEach(function (it) { LABELS[it[1]] = [it[0], "News, " + y[0]]; }); });
  });
  function buildRelated() {
    var list = (RELATED[here] || []).filter(function (h) { return LABELS[h]; });
    if (!list.length) return null;
    var box = mk("div", "sn-pane"), ul = mk("ul", "sn-list sn-related");
    list.forEach(function (h) {
      var li = mk("li"), a = mk("a", "sn-link"); a.href = "/" + h;
      a.appendChild(mk("span", "sn-kicker", LABELS[h][1])); a.appendChild(mk("span", "sn-rel-title", LABELS[h][0]));
      li.appendChild(a); ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }

  /* ---- Cite: this page, plus any paper whose DOI the page links to -------- */
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function pageDate() {
    var d = document.querySelector(".post-meta .news-item__date"); if (!d) return null;
    var m = d.textContent.match(/(\d{1,2})\w*\s+([A-Za-z]+),?\s+(\d{4})/); if (!m) return null;
    var mi = MONTHS.indexOf(m[2]); return mi < 0 ? null : { y: +m[3], m: mi, d: +m[1] };
  }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function today() { var t = new Date(); return { y: t.getFullYear(), m: t.getMonth(), d: t.getDate() }; }
  function pageItem() {
    var title = document.title.replace(/\s*\|\s*Sahir Sharma$/, "").replace(/^Sahir Sharma\s*\|\s*/, "").trim();
    var url = SITE + location.pathname, dt = pageDate(), acc = today(), key = "sharma" + (dt ? dt.y : "nd") + "_" + (slug(title).replace(/-/g, "").slice(0, 16) || "page");
    var accText = MONTHS[acc.m] + " " + acc.d + ", " + acc.y;
    return { name: "This page", file: slug(title) || "page",
      apa: "Sharma, S. (" + (dt ? dt.y + ", " + MONTHS[dt.m] + " " + dt.d : "n.d.") + "). " + title + ". Sahir Sharma. " + (dt ? url : "Retrieved " + accText + ", from " + url),
      bib: "@misc{" + key + ",\n  author = {Sharma, Sahir},\n  title = {{" + title + "}},\n  year = {" + (dt ? dt.y : "n.d.") + "},\n" +
        (dt ? "  month = {" + MONTHS[dt.m].toLowerCase().slice(0, 3) + "},\n" : "") +
        "  howpublished = {Sahir Sharma},\n  url = {" + url + "},\n  urldate = {" + acc.y + "-" + pad(acc.m + 1) + "-" + pad(acc.d) + "}\n}",
      ris: ["TY  - ELEC", "AU  - Sharma, Sahir", "TI  - " + title, dt ? "PY  - " + dt.y : null, dt ? "DA  - " + dt.y + "/" + pad(dt.m + 1) + "/" + pad(dt.d) : null,
        "PB  - Sahir Sharma", "UR  - " + url, "Y2  - " + acc.y + "/" + pad(acc.m + 1) + "/" + pad(acc.d), "ER  - "].filter(Boolean).join("\n") };
  }
  function paperItem(p) {
    var apaNames = p.authors.map(function (a) { return a[0] + ", " + a[1].charAt(0) + "."; });
    var last = apaNames.pop(), url = "https://doi.org/" + p.doi, pg = p.pages.split("-");
    return { name: p.short, file: p.key,
      apa: apaNames.join(", ") + ", & " + last + " (" + p.year + "). " + p.title + ". In " + p.book + " (" + p.series + ") (pp. " + p.pages + "). ACM. " + url,
      bib: "@inproceedings{" + p.key + ",\n  author = {" + p.authors.map(function (a) { return a[0] + ", " + a[1]; }).join(" and ") + "},\n" +
        "  title = {{" + p.title + "}},\n  booktitle = {" + p.book + "},\n  series = {" + p.series + "},\n  year = {" + p.year + "},\n" +
        "  pages = {" + pg[0] + "--" + pg[1] + "},\n  publisher = {Association for Computing Machinery},\n  address = {New York, NY, USA},\n" +
        "  location = {" + p.place + "},\n  doi = {" + p.doi + "},\n  url = {" + url + "}\n}",
      ris: ["TY  - CPAPER"].concat(p.authors.map(function (a) { return "AU  - " + a[0] + ", " + a[1]; }),
        ["TI  - " + p.title, "T2  - " + p.book, "PY  - " + p.year, "SP  - " + pg[0], "EP  - " + pg[1],
         "PB  - Association for Computing Machinery", "CY  - New York, NY, USA", "DO  - " + p.doi, "UR  - " + url, "ER  - "]).join("\n") };
  }
  var FORMATS = [["apa", "APA", "txt"], ["bib", "BibTeX", "bib"], ["ris", "RIS", "ris"]];
  var fmt = "apa"; try { fmt = localStorage.getItem("sn-cite") || "apa"; } catch (e) {}
  if (!FORMATS.some(function (f) { return f[0] === fmt; })) fmt = "apa";
  function buildCite() {
    var items = [pageItem()], hrefs = Array.prototype.map.call(main.querySelectorAll('a[href*="doi.org/"]'), function (a) { return a.href; }).join(" ");
    PAPERS.forEach(function (p) { if (hrefs.indexOf(p.doi) >= 0) items.push(paperItem(p)); });
    var box = mk("div", "sn-pane sn-cite");
    var seg = mk("div", "sn-seg"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Citation format");
    var list = mk("div");
    function render() {
      list.textContent = "";
      Array.prototype.forEach.call(seg.children, function (b) { b.setAttribute("aria-pressed", b.dataset.f === fmt ? "true" : "false"); });
      var ext = FORMATS.filter(function (f) { return f[0] === fmt; })[0][2];
      items.forEach(function (it) {
        var card = mk("div", "sn-cite-item");
        card.appendChild(mk("p", "sn-cite-name", it.name));
        var pre = mk("pre", "sn-cite-text", it[fmt]); pre.tabIndex = 0; card.appendChild(pre);
        var row = mk("div", "sn-cite-row");
        var c = mk("button", "sn-textbtn", "Copy"); c.type = "button"; c.addEventListener("click", function () { copy(it[fmt], "Citation copied"); });
        var d = mk("button", "sn-textbtn", "Download ." + ext); d.type = "button"; d.addEventListener("click", function () { download(it.file + "." + ext, it[fmt]); });
        row.appendChild(c); row.appendChild(d); card.appendChild(row); list.appendChild(card);
      });
      if (items.length > 1) {
        var all = mk("button", "sn-textbtn sn-cite-all", "Download all (" + items.length + ")"); all.type = "button";
        all.addEventListener("click", function () { download("sahir-sharma-citations." + ext, items.map(function (it) { return it[fmt]; }).join(fmt === "apa" ? "\n\n" : "\n\n")); });
        list.appendChild(all);
      }
    }
    FORMATS.forEach(function (f) {
      var b = mk("button", "sn-seg-btn", f[1]); b.type = "button"; b.dataset.f = f[0];
      b.addEventListener("click", function () { fmt = f[0]; try { localStorage.setItem("sn-cite", fmt); } catch (e) {} render(); });
      seg.appendChild(b);
    });
    box.appendChild(seg); box.appendChild(list); render();
    return box;
  }

  /* ---- Quick actions ------------------------------------------------------ */
  var status = mk("p", "sn-status"); status.setAttribute("role", "status"); status.setAttribute("aria-live", "polite");
  var statusTimer;
  function say(msg) { status.textContent = msg; clearTimeout(statusTimer); statusTimer = setTimeout(function () { status.textContent = ""; }, 2400); }
  function copy(text, msg) {
    function fallback() {
      var t = mk("textarea"); t.value = text; t.setAttribute("readonly", ""); t.style.position = "fixed"; t.style.opacity = "0";
      document.body.appendChild(t); t.select(); var ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
      document.body.removeChild(t); say(ok ? msg : "Copy failed. Select the text instead.");
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { say(msg); }, fallback); else fallback();
  }
  function download(name, text) {
    var url = URL.createObjectURL(new Blob([text + "\n"], { type: "text/plain;charset=utf-8" }));
    var a = mk("a"); a.href = url; a.download = name; document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000); say("Downloaded " + name);
  }
  var ICONS = {
    link: '<path d="M6.5 9.5l3-3M7 4.5l1-1a2.8 2.8 0 014 4l-1 1M9 11.5l-1 1a2.8 2.8 0 01-4-4l1-1"/>',
    mail: '<rect x="2" y="3.5" width="12" height="9" rx="1.5"/><path d="M2.5 4.5L8 9l5.5-4.5"/>',
    cv: '<path d="M8 2.5v7M5 7l3 3 3-3M3 12.5h10"/>',
    cite: '<path d="M3.5 4.5h3v3c0 2-1 3.5-3 4M9.5 4.5h3v3c0 2-1 3.5-3 4"/>'
  };
  function actionBtn(tag, label, icon, title) {
    var b = mk(tag, "sn-act"); if (tag === "button") b.type = "button"; b.title = title;
    b.innerHTML = '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICONS[icon] + "</svg>";
    b.appendChild(mk("span", null, label)); return b;
  }
  var citeBtn;
  function buildActions() {
    var box = mk("div", "sn-actions"), row = mk("div", "sn-act-row");
    var l = actionBtn("button", "Link", "link", "Copy a link to the section you are reading");
    l.addEventListener("click", function () { copy(location.origin + location.pathname + (curHead ? "#" + curHead.el.id : ""), curHead ? "Link to this section copied" : "Link copied"); });
    var m = actionBtn("button", "Email", "mail", "Copy Sahir's email address");
    m.addEventListener("click", function () { copy(EMAIL, "Email copied: " + EMAIL); });
    var c = actionBtn("a", "CV", "cv", "Download the CV (PDF)"); c.href = CV; c.setAttribute("download", "");
    citeBtn = actionBtn("button", "Cite", "cite", "Cite this page or its papers"); citeBtn.setAttribute("aria-pressed", "false");
    citeBtn.addEventListener("click", function () { show(activePane === "cite" ? "contents" : "cite"); });
    [l, m, c, citeBtn].forEach(function (b) { row.appendChild(b); });
    box.appendChild(row); box.appendChild(status);
    return box;
  }

  /* ---- The right panel: tabs, one pane at a time, actions at the foot ---- */
  var PANES = [["contents", "Contents", buildContents()], ["glossary", "Glossary", buildGlossary()], ["related", "Related", buildRelated()]]
    .filter(function (p) { return p[2]; });
  var rightBody = mk("div", "sn-body"), tabs = mk("div", "sn-tabs"), activePane = "contents", paneEls = {}, tabEls = {};
  tabs.setAttribute("role", "tablist"); tabs.setAttribute("aria-label", "Page tools");
  var rightTop = mk("div", "sn-tophead"); rightTop.appendChild(progress); rightTop.appendChild(tabs);
  PANES.forEach(function (p, i) {
    var el = p[2]; el.id = "sn-pane-" + p[0]; el.setAttribute("role", "tabpanel"); el.setAttribute("aria-labelledby", "sn-tab-" + p[0]);
    paneEls[p[0]] = el; rightBody.appendChild(el);
    var t = mk("button", "sn-tabbtn", p[1]); t.type = "button"; t.id = "sn-tab-" + p[0]; t.setAttribute("role", "tab"); t.setAttribute("aria-controls", el.id);
    t.addEventListener("click", function () { show(p[0]); });
    t.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return;
      e.preventDefault(); var n = PANES[(i + d + PANES.length) % PANES.length][0]; show(n); tabEls[n].focus();
    });
    tabEls[p[0]] = t; tabs.appendChild(t);
  });
  if (PANES.length < 2) tabs.hidden = true;
  function show(name, init) {
    if (name === "cite" && !paneEls.cite) { paneEls.cite = buildCite(); paneEls.cite.setAttribute("aria-label", "Cite"); rightBody.insertBefore(paneEls.cite, rightBody.querySelector(".sn-reset")); }
    activePane = name;
    Object.keys(paneEls).forEach(function (k) { paneEls[k].hidden = k !== name; });
    Object.keys(tabEls).forEach(function (k) { tabEls[k].setAttribute("aria-selected", k === name ? "true" : "false"); tabEls[k].tabIndex = k === name || (name === "cite" && k === "contents") ? 0 : -1; });
    if (citeBtn) { citeBtn.setAttribute("aria-pressed", name === "cite" ? "true" : "false"); citeBtn.classList.toggle("is-on", name === "cite"); }
    rightBody.scrollTop = 0;
    if (!init && layout.right.pill && wide.matches) setPill("right", false);
  }

  /* ---- Panels ------------------------------------------------------------ */
  function panel(side, title, body, before, after) {
    var p = mk("aside", "sn-rail sn-rail--" + side); p.setAttribute("aria-label", title); p.id = "sn-" + side;
    var head = mk("div", "sn-head");
    var t = mk("p", "sn-title", title); head.appendChild(t);
    var x = mk("button", "sn-close"); x.type = "button"; x.setAttribute("aria-label", "Close " + title); x.innerHTML = "&times;";
    x.addEventListener("click", closeDrawers); head.appendChild(x);
    var h = mk("button", "sn-min", "Hide"); h.type = "button"; h.setAttribute("aria-label", "Shrink " + title); h.setAttribute("aria-expanded", "true");
    h.addEventListener("click", function () { setPill(side, !layout[side].pill); });
    head.appendChild(h);
    p.appendChild(head); if (before) p.appendChild(before); p.appendChild(body); if (after) p.appendChild(after);
    var reset = mk("button", "sn-reset", "Reset layout"); reset.type = "button";
    reset.addEventListener("click", function () { layout = defaults(); save(); apply(); });
    body.appendChild(reset);
    var tab = mk("button", "sn-tab sn-tab--" + side, side === "left" ? "Directory" : "This page");
    tab.type = "button"; tab.setAttribute("aria-controls", p.id); tab.setAttribute("aria-expanded", "false");
    tab.addEventListener("click", function () { toggle(side); });
    document.body.appendChild(p); document.body.appendChild(tab);
    return { panel: p, tab: tab, head: head, min: h };
  }

  /* ---- Wide screens: floating widgets ----------------------------------- */
  /* Each panel docks to one of four safe spots in the margins: top or bottom,
     left or right. Drag it by its title bar and it snaps to the nearest spot.
     "Hide" shrinks it to a small pill. The layout is remembered. */
  var wide = window.matchMedia("(min-width: 1700px)");
  var DOCKS = ["tl", "bl", "tr", "br"];
  function defaults() { return { left: { dock: "tl", pill: false }, right: { dock: "tr", pill: false } }; }
  var layout = defaults();
  try {
    var saved = JSON.parse(localStorage.getItem("sn-layout") || "null");
    ["left", "right"].forEach(function (s) {
      if (saved && saved[s] && DOCKS.indexOf(saved[s].dock) >= 0) layout[s] = { dock: saved[s].dock, pill: !!saved[s].pill };
    });
    localStorage.removeItem("sn-min-left"); localStorage.removeItem("sn-min-right");
  } catch (e) {}
  function save() { try { localStorage.setItem("sn-layout", JSON.stringify(layout)); } catch (e) {} }
  function other(side) { return side === "left" ? "right" : "left"; }
  function sideOf(dock) { return dock.charAt(1); }

  function apply() {
    ["left", "right"].forEach(function (s) {
      var o = s === "left" ? L : R, me = layout[s], them = layout[other(s)];
      DOCKS.forEach(function (d) { o.panel.classList.remove("sn-dock-" + d); });
      o.panel.classList.add("sn-dock-" + me.dock);
      o.panel.classList.toggle("sn-pill", me.pill);
      o.min.textContent = me.pill ? "Show" : "Hide";
      o.min.setAttribute("aria-expanded", me.pill ? "false" : "true");
      /* Two panels in one margin share its height. */
      var shared = sideOf(me.dock) === sideOf(them.dock);
      o.panel.style.setProperty("--sn-mh", !shared ? "calc(100vh - 104px)" : them.pill ? "calc(100vh - 168px)" : "calc((100vh - 116px) / 2)");
    });
    var custom = JSON.stringify(layout) !== JSON.stringify(defaults());
    document.documentElement.classList.toggle("sn-custom", custom);
  }
  function setPill(side, on) { layout[side].pill = on; save(); apply(); }
  function place(side, dock) {
    var o = other(side);
    if (layout[o].dock === dock) {
      /* Spot taken: the other panel moves to the free spot on its side. */
      layout[o].dock = (dock.charAt(0) === "t" ? "b" : "t") + dock.charAt(1);
    }
    layout[side].dock = dock; save(); apply();
  }
  function nearest(x, y) { return (y < innerHeight / 2 ? "t" : "b") + (x < innerWidth / 2 ? "l" : "r"); }

  var ghost = mk("div", "sn-ghost"); ghost.setAttribute("aria-hidden", "true");
  function drag(side) {
    var o = side === "left" ? L : R, p = o.panel, start = null, moved = false, dx = 0, dy = 0;
    o.head.addEventListener("pointerdown", function (e) {
      if (!wide.matches || e.button !== 0 || e.target.closest("button")) return;
      var r = p.getBoundingClientRect(); start = { x: e.clientX, y: e.clientY }; dx = e.clientX - r.left; dy = e.clientY - r.top; moved = false;
      o.head.setPointerCapture(e.pointerId);
    });
    o.head.addEventListener("pointermove", function (e) {
      if (!start) return;
      if (!moved && Math.abs(e.clientX - start.x) + Math.abs(e.clientY - start.y) < 6) return;
      if (!moved) {
        moved = true; var r = p.getBoundingClientRect();
        p.classList.add("is-dragging"); p.style.width = r.width + "px"; p.style.height = r.height + "px";
        ghost.style.width = r.width + "px"; ghost.style.height = Math.min(r.height, innerHeight / 2 - 24) + "px";
        document.body.appendChild(ghost);
      }
      var x = Math.max(0, Math.min(innerWidth - p.offsetWidth, e.clientX - dx));
      var y = Math.max(0, Math.min(innerHeight - 40, e.clientY - dy));
      p.style.left = x + "px"; p.style.top = y + "px";
      var d = nearest(x + p.offsetWidth / 2, y + Math.min(p.offsetHeight, 200) / 2);
      ghost.className = "sn-ghost sn-dock-" + d;
    });
    function end(e) {
      if (!start) return; start = null;
      if (!moved) return;
      var r = p.getBoundingClientRect();
      p.classList.remove("is-dragging"); ["left", "top", "width", "height"].forEach(function (k) { p.style[k] = ""; });
      if (ghost.parentNode) ghost.parentNode.removeChild(ghost);
      place(side, nearest(r.left + r.width / 2, r.top + Math.min(r.height, 200) / 2));
    }
    o.head.addEventListener("pointerup", end); o.head.addEventListener("pointercancel", end);
    /* Keyboard: focus the title bar, then use the arrow keys to move it. */
    o.head.tabIndex = 0; o.head.setAttribute("aria-label", "Move " + p.getAttribute("aria-label") + " with the arrow keys");
    o.head.addEventListener("keydown", function (e) {
      if (!wide.matches || e.target !== o.head) return;
      var d = layout[side].dock, v = d.charAt(0), s = d.charAt(1);
      if (e.key === "ArrowUp") v = "t"; else if (e.key === "ArrowDown") v = "b";
      else if (e.key === "ArrowLeft") s = "l"; else if (e.key === "ArrowRight") s = "r"; else return;
      e.preventDefault(); place(side, v + s);
    });
  }

  var L = panel("left", "Site directory", buildDirectory());
  /* Start the directory scrolled to the page you are on. */
  var cur = L.panel.querySelector(".is-here"), body = L.panel.querySelector(".sn-body");
  if (cur && body) body.scrollTop = Math.max(0, cur.offsetTop - body.clientHeight / 2);
  var R = panel("right", "On this page", rightBody, rightTop, buildActions());
  show("contents", true);
  apply(); drag("left"); drag("right");
  var scrim = mk("div", "sn-scrim"); scrim.addEventListener("click", closeDrawers); document.body.appendChild(scrim);

  /* Phones: a menu item for the directory. */
  var navLinks = document.querySelector(".nav__links");
  if (navLinks) {
    var li = mk("li", "sn-menu-item"); var b = mk("button", "sn-menu-btn", "Site directory"); b.type = "button";
    b.addEventListener("click", function () {
      var nav = document.querySelector(".nav"), tg = document.querySelector("[data-nav-toggle]");
      if (nav) nav.classList.remove("is-open"); if (tg) tg.setAttribute("aria-expanded", "false");
      toggle("left");
    });
    li.appendChild(b);
    var theme = navLinks.querySelector(".nav__theme");
    navLinks.insertBefore(li, theme || null);
    var li2 = mk("li", "sn-menu-item"); var b2 = mk("button", "sn-menu-btn", "Page tools"); b2.type = "button";
    b2.addEventListener("click", function () {
      var nav = document.querySelector(".nav"), tg = document.querySelector("[data-nav-toggle]");
      if (nav) nav.classList.remove("is-open"); if (tg) tg.setAttribute("aria-expanded", "false");
      toggle("right");
    });
    li2.appendChild(b2); navLinks.insertBefore(li2, theme || null);
  }

  var openSide = null, lastFocus = null;
  function toggle(side) {
    if (openSide === side) return closeDrawers();
    closeDrawers(true);
    var o = side === "left" ? L : R;
    lastFocus = document.activeElement;
    document.documentElement.classList.add("sn-open-" + side);
    o.tab.setAttribute("aria-expanded", "true");
    openSide = side;
    var f = o.panel.querySelector(".is-here, .is-on, .sn-close"); if (f) f.focus({ preventScroll: false });
  }
  function closeDrawers(silent) {
    if (!openSide) return;
    document.documentElement.classList.remove("sn-open-left", "sn-open-right");
    L.tab.setAttribute("aria-expanded", "false"); R.tab.setAttribute("aria-expanded", "false");
    openSide = null;
    if (!silent && lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDrawers(); });

  /* Where am I: highlight the current section, and fill the progress line. */
  var ticking = false;
  function spy() {
    ticking = false;
    var doc = document.documentElement, max = doc.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 1) + ")";
    var cur = null, line = innerHeight * 0.3;
    heads.forEach(function (h) { if (h.el.getBoundingClientRect().top < line) cur = h; });
    curHead = cur;
    heads.forEach(function (h) { h.a.classList.toggle("is-on", h === cur); if (h === cur) h.a.setAttribute("aria-current", "location"); else h.a.removeAttribute("aria-current"); });
  }
  window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(spy); } }, { passive: true });
  window.addEventListener("resize", spy);
  spy();
})();
