/*
  Site développé par phomsay pour zaki.
  Contact Discord : @phomsay671.
  Dev web : phomsay. Admin : sauci.
  Recherche et édition : Zaki & B.
*/

(function () {
  const initBackToTop = () => {
    let backToTop = document.querySelector(".back-to-top");
    if (!backToTop) {
      backToTop = document.createElement("button");
      backToTop.className = "back-to-top";
      backToTop.type = "button";
      backToTop.setAttribute("aria-label", "Revenir en haut de la page");
      backToTop.title = "Revenir en haut";

      const label = document.createElement("span");
      label.setAttribute("aria-hidden", "true");
      label.textContent = "↑";
      backToTop.append(label);
      document.body.append(backToTop);
    }

    const syncBackToTop = () => {
      backToTop.classList.toggle("is-visible", window.scrollY > 420);
    };

    window.addEventListener("scroll", syncBackToTop, { passive: true });
    backToTop.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    syncBackToTop();
  };

  const LOCATION_KEYWORDS = [
    "Plaines d'Amakna",
    "Forêt d'Amakna",
    "Montagne des Craqueleurs",
    "Montagne des Bworks",
    "Montagne de la Gragne",
    "Massif de Cania",
    "Pics de Cania",
    "Plaines de Cania",
    "Village de Gisgoul",
    "Île de Moon",
    "Île des Wabbits",
    "Île d'Otomaï",
    "Île de Groblak",
    "Île des Poissons-Lunes",
    "Île de la Valmeuse",
    "Île de Sakaï",
    "Marais d'Ah Min",
    "Marais des Limbes",
    "Vallée de GreenGrove",
    "Abysses de Sufokia",
    "Monde des Douze",
    "Amakna",
    "Astrub",
    "Bonta",
    "Brâkmar",
    "Sufokia",
    "Tainéla",
    "Frigost",
    "Saharach",
    "Pandala",
    "Cania",
    "Gisgoul",
    "Otomaï",
    "Ombrage",
    "Ladrône",
    "Trouée d'Eni",
    "Donjon",
    "Cavernes",
    "Caverne",
    "Grotte",
    "Grottes",
    "Souterrains",
    "Mines",
    "Marais",
    "Cimetière",
    "Cimetières",
    "Tourbière",
    "Désert",
    "Plaines",
    "Plaine",
    "Forêt",
    "Forêts",
    "Campagnes",
    "Champs",
    "Montagne",
    "Village",
    "Villages",
    "Rivage",
    "Rivages",
    "Côtes",
    "Littoral",
    "Lac",
    "Rivière",
    "Abysses",
    "Océan",
    "Vallée",
    "Égouts"
  ];

  const GENERIC_LOCATION = "Monde des Douze";

  const getEntryLocation = (page) => {
    const explicit = page.dataset.bestiaryLocation?.trim();
    if (explicit) return explicit;

    const text = page.textContent ? page.textContent.replace(/\s+/g, " ") : "";
    if (!text) return GENERIC_LOCATION;

    const keywords = [...LOCATION_KEYWORDS].sort((a, b) => b.length - a.length);
    const sentences = text.split(/(?<=[.!?…])\s+/).map((sentence) => sentence.trim()).filter(Boolean);

    let generic = "";
    for (const sentence of sentences) {
      const matches = [];
      for (const keyword of keywords) {
        if (keyword === GENERIC_LOCATION) continue;
        if (matches.some((match) => match.includes(keyword))) continue;
        const pattern = new RegExp(`\\b${keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
        if (pattern.test(sentence)) {
          matches.push(keyword);
          if (matches.length >= 2) break;
        }
      }
      if (matches.length) {
        return matches[0] + (matches[1] ? `, ${matches[1]}` : "");
      }
      if (!generic && new RegExp(`\\b${GENERIC_LOCATION}\\b`, "i").test(sentence)) {
        generic = GENERIC_LOCATION;
      }
    }

    return generic || GENERIC_LOCATION;
  };

  const FAMILY_VARIETIES = {
    "famille-taures": {
      "title": "Taures",
      "items": [
        {
          "name": "Pubertaure",
          "image": "/assets/bestiaire/varietes/waven-617-detoure.webp"
        },
        {
          "name": "Costaure",
          "image": "/assets/bestiaire/varietes/waven-975.webp"
        },
        {
          "name": "Taurino",
          "image": "/assets/bestiaire/varietes/waven-878.webp"
        },
        {
          "name": "Grabataure",
          "image": "/assets/bestiaire/varietes/waven-207.webp"
        },
        {
          "name": "Mooman",
          "image": "/assets/bestiaire/varietes/waven-443.webp"
        },
        {
          "name": "Préhistauric",
          "image": "/assets/bestiaire/varietes/waven-691.webp"
        },
        {
          "name": "Taurrida",
          "image": "/assets/bestiaire/varietes/waven-332.webp"
        },
        {
          "name": "Gladiataure",
          "image": "/assets/bestiaire/varietes/waven-877.webp"
        }
      ]
    },
    "famille-vampyres": {
      "title": "Vampyres",
      "items": [
        {
          "name": "Vampyre Sauvage",
          "image": "/assets/bestiaire/varietes/waven-569-detoure.webp"
        },
        {
          "name": "Vampyre Bestial",
          "image": "/assets/bestiaire/varietes/waven-91.webp"
        },
        {
          "name": "Baronne Vampyre",
          "image": "/assets/bestiaire/varietes/waven-455.webp"
        },
        {
          "name": "Comtesse Vampyre",
          "image": "/assets/bestiaire/varietes/waven-453.webp"
        },
        {
          "name": "Comte Vampyre",
          "image": "/assets/bestiaire/varietes/waven-119.webp"
        },
        {
          "name": "Baron Vampyre",
          "image": "/assets/bestiaire/varietes/waven-743.webp"
        }
      ]
    },
    "famille-foret-albuera": {
      "title": "Créatures de la forêt d’Albuera",
      "items": [
        {
          "name": "Buzarre",
          "image": "/assets/bestiaire/varietes/dofus-touch-4215.webp"
        },
        {
          "name": "Balours",
          "image": "/assets/bestiaire/varietes/dofus-touch-4211.webp"
        },
        {
          "name": "Rakette",
          "image": "/assets/bestiaire/varietes/dofus-touch-4213.webp"
        }
      ]
    },
    "famille-creatures-belladone": {
      "title": "Créatures de Belladone",
      "items": [
        {
          "name": "Marbmure",
          "image": "/assets/bestiaire/varietes/dofus-touch-4221.webp"
        },
        {
          "name": "Dolomain",
          "image": "/assets/bestiaire/varietes/dofus-touch-4225.webp"
        },
        {
          "name": "Caillatak",
          "image": "/assets/bestiaire/varietes/dofus-touch-4219.webp"
        },
        {
          "name": "Ragnaroche",
          "image": "/assets/bestiaire/varietes/dofus-touch-4223.webp"
        }
      ]
    },
    "famille-nimbos-dure-tete": {
      "title": "Nimbos Dure-Tête",
      "items": [
        {
          "name": "Cavalier Brise-pierre",
          "image": "/assets/bestiaire/varietes/dofus-touch-3582.webp"
        },
        {
          "name": "Cavalier Ronimbos",
          "image": "/assets/bestiaire/varietes/dofus-touch-3583.webp"
        },
        {
          "name": "Cuirhacher",
          "image": "/assets/bestiaire/varietes/dofus-touch-3580.webp"
        },
        {
          "name": "Nimbroyeur",
          "image": "/assets/bestiaire/varietes/dofus-touch-3584.webp"
        },
        {
          "name": "Cogneroc",
          "image": "/assets/bestiaire/varietes/dofus-touch-3581.webp"
        }
      ]
    },
    "famille-dodus": {
      "title": "Dodus",
      "items": [
        {
          "name": "Dokachu",
          "image": "/assets/bestiaire/varietes/dofus-touch-3614.webp"
        },
        {
          "name": "Dolbinos",
          "image": "/assets/bestiaire/varietes/dofus-touch-3615.webp"
        },
        {
          "name": "Dolivar",
          "image": "/assets/bestiaire/varietes/dofus-touch-3616.webp"
        }
      ]
    },
    "famille-ames-egarees": {
      "title": "Âmes égarées",
      "items": [
        {
          "name": "Kaeneko",
          "image": "/assets/bestiaire/varietes/dofus-touch-4401.webp"
        },
        {
          "name": "Onirakam",
          "image": "/assets/bestiaire/varietes/dofus-touch-4405.webp"
        },
        {
          "name": "Yukisamara",
          "image": "/assets/bestiaire/varietes/dofus-touch-4403.webp"
        }
      ]
    },
    "famille-corindontes": {
      "title": "Corindontes",
      "items": [
        {
          "name": "Fungus Primitif",
          "image": "/assets/bestiaire/varietes/dofus-touch-4084.webp"
        },
        {
          "name": "Golem de cristaux",
          "image": "/assets/bestiaire/varietes/dofus-touch-4086.webp"
        },
        {
          "name": "Roc d’abondance",
          "image": "/assets/bestiaire/varietes/dofus-touch-4088.webp"
        }
      ]
    },
    "famille-sableopteres": {
      "title": "Sabléoptères",
      "items": [
        {
          "name": "Mantueuse",
          "image": "/assets/bestiaire/varietes/wakfu-5475.webp"
        },
        {
          "name": "Scaravageur",
          "image": "/assets/bestiaire/varietes/wakfu-5476.webp"
        },
        {
          "name": "Pillheurt",
          "image": "/assets/bestiaire/varietes/wakfu-5477.webp"
        }
      ]
    },
    "famille-tropikes": {
      "title": "Tropikes",
      "items": [
        {
          "name": "Psykoko",
          "image": "/assets/bestiaire/varietes/wakfu-3858.webp"
        },
        {
          "name": "Kokolérik",
          "image": "/assets/bestiaire/varietes/wakfu-3859.webp"
        },
        {
          "name": "Kokolosse",
          "image": "/assets/bestiaire/varietes/wakfu-3860.webp"
        }
      ]
    },
    "famille-steamers-ereboria": {
      "title": "Steamers d’Ereboria",
      "items": [
        {
          "name": "Mékano",
          "image": "/assets/bestiaire/varietes/wakfu-5397.webp"
        },
        {
          "name": "Artilleur d'élite",
          "image": "/assets/bestiaire/varietes/wakfu-5398.webp"
        },
        {
          "name": "Unité stasificatrice",
          "image": "/assets/bestiaire/varietes/wakfu-5399.webp"
        }
      ]
    },
    "famille-kannivores": {
      "title": "Kannivores",
      "items": [
        {
          "name": "Phéromane",
          "image": "/assets/bestiaire/varietes/wakfu-3861.webp"
        },
        {
          "name": "Dionatrape",
          "image": "/assets/bestiaire/varietes/wakfu-3862.webp"
        },
        {
          "name": "Tropiliane",
          "image": "/assets/bestiaire/varietes/wakfu-3863.webp"
        }
      ]
    },
    "famille-poisseux-abyssaux": {
      "title": "Poisseux abyssaux",
      "items": [
        {
          "name": "Petit-poisseux",
          "image": "/assets/bestiaire/varietes/wakfu-5391.webp"
        },
        {
          "name": "Cogneur abyssal",
          "image": "/assets/bestiaire/varietes/wakfu-5392.webp"
        },
        {
          "name": "Assassirène",
          "image": "/assets/bestiaire/varietes/wakfu-5393.webp"
        }
      ]
    },
    "famille-blerox": {
      "title": "Blérox",
      "items": [
        {
          "name": "Fouirox",
          "image": "/assets/bestiaire/varietes/wakfu-4203.webp"
        },
        {
          "name": "Blérage",
          "image": "/assets/bestiaire/varietes/wakfu-4204.webp"
        },
        {
          "name": "Blérours",
          "image": "/assets/bestiaire/varietes/wakfu-4205.webp"
        }
      ]
    },
    "famille-fleopards": {
      "title": "Fléopards",
      "items": [
        {
          "name": "Fléroce",
          "image": "/assets/bestiaire/varietes/wakfu-5047.webp"
        },
        {
          "name": "Flémard",
          "image": "/assets/bestiaire/varietes/wakfu-5048.webp"
        },
        {
          "name": "Flétide",
          "image": "/assets/bestiaire/varietes/wakfu-5049.webp"
        }
      ]
    },
    "famille-machines-de-nox": {
      "title": "Machines de Nox",
      "items": [
        {
          "name": "Noxus IV",
          "image": "/assets/bestiaire/varietes/wakfu-5647.webp"
        },
        {
          "name": "Noxilte",
          "image": "/assets/bestiaire/varietes/wakfu-5648.webp"
        },
        {
          "name": "Noxelanste",
          "image": "/assets/bestiaire/varietes/wakfu-5649.webp"
        }
      ]
    },
    "famille-vandalienes": {
      "title": "Vandaliénés",
      "items": [
        {
          "name": "Boiseux",
          "image": "/assets/bestiaire/varietes/wakfu-5167.webp"
        },
        {
          "name": "Uto-pic",
          "image": "/assets/bestiaire/varietes/wakfu-5168.webp"
        },
        {
          "name": "Assassinge",
          "image": "/assets/bestiaire/varietes/wakfu-5169.webp"
        }
      ]
    },
    "famille-toundrasoirs": {
      "title": "Toundrasoirs",
      "items": [
        {
          "name": "Tigris",
          "image": "/assets/bestiaire/varietes/wakfu-5185.webp"
        },
        {
          "name": "Loupin",
          "image": "/assets/bestiaire/varietes/wakfu-5186.webp"
        },
        {
          "name": "Renard Valo",
          "image": "/assets/bestiaire/varietes/wakfu-5187.webp"
        }
      ]
    },
    "famille-crustargneux": {
      "title": "Crustargneux",
      "items": [
        {
          "name": "Cwabotteur",
          "image": "/assets/bestiaire/varietes/wakfu-5179.webp"
        },
        {
          "name": "Pincision",
          "image": "/assets/bestiaire/varietes/wakfu-5180.webp"
        },
        {
          "name": "Pinsulaire",
          "image": "/assets/bestiaire/varietes/wakfu-5181.webp"
        }
      ]
    },
    "famille-primassifs": {
      "title": "Primassifs",
      "items": [
        {
          "name": "Teralonyx",
          "image": "/assets/bestiaire/varietes/wakfu-5629.webp"
        },
        {
          "name": "Terronite",
          "image": "/assets/bestiaire/varietes/wakfu-5630.webp"
        },
        {
          "name": "Rhinocéroc",
          "image": "/assets/bestiaire/varietes/wakfu-5631.webp"
        }
      ]
    },
    "famille-savanastraux": {
      "title": "Savanastraux",
      "items": [
        {
          "name": "Mâle luné",
          "image": "/assets/bestiaire/varietes/wakfu-5635.webp"
        },
        {
          "name": "Astrompe",
          "image": "/assets/bestiaire/varietes/wakfu-5636.webp"
        },
        {
          "name": "Chimère veilleuse",
          "image": "/assets/bestiaire/varietes/wakfu-5637.webp"
        }
      ]
    },
    "famille-ferociraptors": {
      "title": "Férociraptors",
      "items": [
        {
          "name": "Vélociraptueur",
          "image": "/assets/bestiaire/varietes/wakfu-5623.webp"
        },
        {
          "name": "Nabuchodonosaur",
          "image": "/assets/bestiaire/varietes/wakfu-5624.webp"
        },
        {
          "name": "Avalodon",
          "image": "/assets/bestiaire/varietes/wakfu-5625.webp"
        }
      ]
    },
    "famille-noirespores": {
      "title": "Noirespores",
      "items": [
        {
          "name": "Haploïde Sporulateur",
          "image": "/assets/bestiaire/varietes/wakfu-2973.webp"
        },
        {
          "name": "Amionite Bicéphaloïde",
          "image": "/assets/bestiaire/varietes/wakfu-2974.webp"
        },
        {
          "name": "Coulemellanche Sauteur",
          "image": "/assets/bestiaire/varietes/wakfu-2975.webp"
        },
        {
          "name": "Cêpolourpode Ecrasant",
          "image": "/assets/bestiaire/varietes/wakfu-2988.webp"
        }
      ]
    },
    "famille-phytomorphes": {
      "title": "Phytomorphes",
      "items": [
        {
          "name": "Méristhaine",
          "image": "/assets/bestiaire/varietes/wakfu-5274.webp"
        },
        {
          "name": "Champidiable",
          "image": "/assets/bestiaire/varietes/wakfu-5275.webp"
        },
        {
          "name": "Virescent",
          "image": "/assets/bestiaire/varietes/wakfu-5276.webp"
        }
      ]
    },
    "famille-videants": {
      "title": "Vidéants",
      "items": [
        {
          "name": "Echinoidéant",
          "image": "/assets/bestiaire/varietes/wakfu-5280.webp"
        },
        {
          "name": "Inanite",
          "image": "/assets/bestiaire/varietes/wakfu-5281.webp"
        },
        {
          "name": "Chrysavide",
          "image": "/assets/bestiaire/varietes/wakfu-5282.webp"
        }
      ]
    },
    "famille-demhorribles": {
      "title": "Démhorribles",
      "items": [
        {
          "name": "Sangsure",
          "image": "/assets/bestiaire/varietes/wakfu-5286.webp"
        },
        {
          "name": "Rapace dépeceur",
          "image": "/assets/bestiaire/varietes/wakfu-5287.webp"
        },
        {
          "name": "Condamnateur",
          "image": "/assets/bestiaire/varietes/wakfu-5288.webp"
        }
      ]
    },
    "famille-plantigardes": {
      "title": "Plantigardes",
      "items": [
        {
          "name": "Oursonge",
          "image": "/assets/bestiaire/varietes/wakfu-5238.webp"
        },
        {
          "name": "Boursouflé",
          "image": "/assets/bestiaire/varietes/wakfu-5239.webp"
        },
        {
          "name": "Koung Fours",
          "image": "/assets/bestiaire/varietes/wakfu-5240.webp"
        }
      ]
    },
    "famille-carapattes": {
      "title": "Carapattes",
      "items": [
        {
          "name": "Dragonorrhée",
          "image": "/assets/bestiaire/varietes/wakfu-5232.webp"
        },
        {
          "name": "Caméléhombre",
          "image": "/assets/bestiaire/varietes/wakfu-5233.webp"
        },
        {
          "name": "Torturbulent",
          "image": "/assets/bestiaire/varietes/wakfu-5234.webp"
        }
      ]
    },
    "famille-cagnardeurs": {
      "title": "Cagnardeurs",
      "items": [
        {
          "name": "Castorbital",
          "image": "/assets/bestiaire/varietes/wakfu-5173.webp"
        },
        {
          "name": "Tatourbillon",
          "image": "/assets/bestiaire/varietes/wakfu-5174.webp"
        },
        {
          "name": "Carabajoie",
          "image": "/assets/bestiaire/varietes/wakfu-5175.webp"
        }
      ]
    },
    "famille-moogrrs": {
      "title": "Moogrrs",
      "items": [
        {
          "name": "Moomouche",
          "image": "/assets/bestiaire/varietes/wakfu-4755.webp"
        },
        {
          "name": "Moogrron",
          "image": "/assets/bestiaire/varietes/wakfu-4756.webp"
        },
        {
          "name": "Moogrr",
          "image": "/assets/bestiaire/varietes/wakfu-4757.webp"
        }
      ]
    },
    "famille-sleks": {
      "title": "Sleks",
      "items": [
        {
          "name": "Magislek",
          "image": "/assets/bestiaire/varietes/wakfu-4246.webp"
        },
        {
          "name": "Long Brick",
          "image": "/assets/bestiaire/varietes/wakfu-4247.webp"
        },
        {
          "name": "Crasslek",
          "image": "/assets/bestiaire/varietes/wakfu-4248.webp"
        }
      ]
    },
    "famille-moines": {
      "title": "Moines",
      "items": [
        {
          "name": "Raymond Garden",
          "image": "/assets/bestiaire/varietes/wakfu-1777.webp"
        },
        {
          "name": "Grimm Beurguen",
          "image": "/assets/bestiaire/varietes/wakfu-1778.webp"
        },
        {
          "name": "Gros Nambourg",
          "image": "/assets/bestiaire/varietes/wakfu-1779.webp"
        }
      ]
    },
    "famille-flaqueux": {
      "title": "Flaqueux",
      "items": [
        {
          "name": "Chef Flaqueux",
          "image": "/assets/bestiaire/varietes/wakfu-4717.webp"
        },
        {
          "name": "Guerrier Flaqueux",
          "image": "/assets/bestiaire/varietes/wakfu-4718.webp"
        },
        {
          "name": "Mama Flaqueuse",
          "image": "/assets/bestiaire/varietes/wakfu-4719.webp"
        }
      ]
    },
    "famille-smares": {
      "title": "Smares",
      "items": [
        {
          "name": "Smarmot",
          "image": "/assets/bestiaire/varietes/wakfu-4228.webp"
        },
        {
          "name": "Gros Smare",
          "image": "/assets/bestiaire/varietes/wakfu-4229.webp"
        },
        {
          "name": "Smare Couatique",
          "image": "/assets/bestiaire/varietes/wakfu-4230.webp"
        }
      ]
    },
    "famille-chuchoteurs": {
      "title": "Chuchoteurs",
      "items": [
        {"name":"Fantassins d'Argent","image":"/assets/bestiaire/varietes/waven-394.webp"},
        {"name":"Archers d'Argent","image":"/assets/bestiaire/varietes/waven-375.webp"},
        {"name":"Baliste argentée","image":"/assets/bestiaire/varietes/waven-851.webp"},
        {"name":"Chuchoteur Échassier Argenté","image":"/assets/bestiaire/varietes/waven-770.webp"},
        {"name":"Chevalier d'Argent Porté","image":"/assets/bestiaire/varietes/waven-402.webp"},
        {"name":"Chevaliers d'Argent","image":"/assets/bestiaire/varietes/waven-976.webp"},
        {"name":"Sentinelle Craquelée Argentée","image":"/assets/bestiaire/varietes/waven-74.webp"},
        {"name":"Conjurateurs Chuchoteurs Argentés","image":"/assets/bestiaire/varietes/waven-657.webp"},
        {
          "name": "Chuchoteurs Fantassins",
          "image": "/assets/bestiaire/varietes/wakfu-2074.webp"
        },
        {
          "name": "Chuchoteurs Arbalétriers",
          "image": "/assets/bestiaire/varietes/wakfu-2075.webp"
        },
        {
          "name": "Chuchoteur Porte-Etendard",
          "image": "/assets/bestiaire/varietes/wakfu-2076.webp"
        },
        {
          "name": "Craqueleur Chuchoté",
          "image": "/assets/bestiaire/varietes/wakfu-2078.webp"
        },
        {
          "name": "Craqueboule Chuchoté",
          "image": "/assets/bestiaire/varietes/wakfu-2083.webp"
        },
        {
          "name": "Grand Craqueleur Chuchoté",
          "image": "/assets/bestiaire/varietes/wakfu-2084.webp"
        }
      ]
    },
    "famille-gerbouilles": {
      "title": "Gerbouilles",
      "items": [
        {
          "name": "Bébé Gerbouille",
          "image": "/assets/bestiaire/varietes/wakfu-5128.webp"
        },
        {
          "name": "Gerbouille",
          "image": "/assets/bestiaire/varietes/wakfu-5129.webp"
        },
        {
          "name": "Pépé Gerbouille",
          "image": "/assets/bestiaire/varietes/wakfu-5130.webp"
        }
      ]
    },
    "famille-hibourgs": {
      "title": "Hibourgs",
      "items": [
        {
          "name": "Minibourg",
          "image": "/assets/bestiaire/varietes/wakfu-5134.webp"
        },
        {
          "name": "Mage Hibourg",
          "image": "/assets/bestiaire/varietes/wakfu-5135.webp"
        },
        {
          "name": "Gentibourg",
          "image": "/assets/bestiaire/varietes/wakfu-5136.webp"
        }
      ]
    },
    "famille-bilbyboys": {
      "title": "Bilbyboys",
      "items": [
        {
          "name": "Bilbyboy Framboise",
          "image": "/assets/bestiaire/varietes/wakfu-2465.webp"
        },
        {
          "name": "Bilbygirl Menthe",
          "image": "/assets/bestiaire/varietes/wakfu-2466.webp"
        },
        {
          "name": "Bilbyboy Fraise",
          "image": "/assets/bestiaire/varietes/wakfu-2467.webp"
        },
        {
          "name": "Bilbygirl Citron",
          "image": "/assets/bestiaire/varietes/wakfu-2468.webp"
        }
      ]
    },
    "famille-alchillusions": {
      "title": "Alchillusions",
      "items": [
        {
          "name": "Dodox",
          "image": "/assets/bestiaire/varietes/dofus-3394.webp"
        },
        {
          "name": "Drosérâle",
          "image": "/assets/bestiaire/varietes/dofus-3396.webp"
        },
        {
          "name": "Krakal",
          "image": "/assets/bestiaire/varietes/dofus-3393.webp"
        },
        {
          "name": "Nessil",
          "image": "/assets/bestiaire/varietes/dofus-3392.webp"
        },
        {
          "name": "Termystique",
          "image": "/assets/bestiaire/varietes/dofus-3395.webp"
        }
      ]
    },
    "famille-animalades": {
      "title": "Animalades",
      "items": [
        {
          "name": "Arakmuté",
          "image": "/assets/bestiaire/varietes/dofus-4818.webp"
        },
        {
          "name": "Araknosé",
          "image": "/assets/bestiaire/varietes/dofus-4817.webp"
        },
        {"name":"Arachitik la Souffreteuse","image":"/assets/bestiaire/varietes/dofus-2312.webp"},
        {"name":"Tofurapin le Pétri","image":"/assets/bestiaire/varietes/dofus-2356.webp"}
      ]
    },
    "famille-animaux-de-la-foret": {
      "title": "Animaux de la forêt",
      "items": [
        {
          "name": "Écurouille",
          "image": "/assets/bestiaire/varietes/dofus-4823.webp"
        },
        {"name":"Milipatte la Griffe","image":"/assets/bestiaire/varietes/dofus-2333.webp"},
        {"name":"Preskapwal le Tendancieux","image":"/assets/bestiaire/varietes/dofus-2349.webp"},
        {"name":"Sangria le Fruité","image":"/assets/bestiaire/varietes/dofus-2353.webp"}
      ]
    },
    "famille-animaux-des-champs": {
      "title": "Animaux des Champs",
      "items": [
        {
          "name": "Bourdard",
          "image": "/assets/bestiaire/varietes/dofus-4547.webp"
        },
        {
          "name": "Serpentin",
          "image": "/assets/bestiaire/varietes/dofus-288.webp"
        },
        {
          "name": "Souris Verte",
          "image": "/assets/bestiaire/varietes/dofus-294.webp"
        },
        {
          "name": "Sousouris Agressive",
          "image": "/assets/bestiaire/varietes/dofus-4819.webp"
        },
        {"name":"Bourde le Maladroit","image":"/assets/bestiaire/varietes/dofus-4547.webp"},
        {"name":"Larvaloeil l'Émue","image":"/assets/bestiaire/varietes/dofus-2448.webp"},
        {"name":"Serpistol l'Illustre","image":"/assets/bestiaire/varietes/dofus-288.webp"},
        {"name":"Souristiti l'Immortalisée","image":"/assets/bestiaire/varietes/dofus-294.webp"}
      ]
    },
    "famille-arak-hai": {
      "title": "Arak-haï",
      "items": [
        {
          "name": "Dardalaine",
          "image": "/assets/bestiaire/varietes/dofus-3992.webp"
        },
        {
          "name": "Gargantûl",
          "image": "/assets/bestiaire/varietes/dofus-3995.webp"
        },
        {
          "name": "Néfileuse",
          "image": "/assets/bestiaire/varietes/dofus-3993.webp"
        },
        {
          "name": "Saltik",
          "image": "/assets/bestiaire/varietes/dofus-3994.webp"
        }
      ]
    },
    "famille-armee-de-brume": {
      "title": "Armée de brume",
      "items": [
        {
          "name": "Jiangshi-Nobi",
          "image": "/assets/bestiaire/varietes/dofus-6386.webp"
        },
        {
          "name": "Kabushido",
          "image": "/assets/bestiaire/varietes/dofus-6387.webp"
        },
        {
          "name": "Onabu-Geisha",
          "image": "/assets/bestiaire/varietes/dofus-6385.webp"
        },
        {
          "name": "Tambouraï",
          "image": "/assets/bestiaire/varietes/dofus-6384.webp"
        },
        {
          "name": "Tsukinochi",
          "image": "/assets/bestiaire/varietes/dofus-6383.webp"
        },
        {"name":"Jiankor le Radoteur","image":"/assets/bestiaire/varietes/dofus-6386.webp"},
        {"name":"Onabuémangé la Rassasiée","image":"/assets/bestiaire/varietes/dofus-6385.webp"},
        {"name":"Tambouille le Gastronome","image":"/assets/bestiaire/varietes/dofus-6384.webp"},
        {"name":"Tsucékoi la Colporteuse","image":"/assets/bestiaire/varietes/dofus-6383.webp"}
      ]
    },
    "famille-asservis": {
      "title": "Asservis",
      "items": [
        {
          "name": "Armécréante",
          "image": "/assets/bestiaire/varietes/dofus-5979.webp"
        },
        {
          "name": "Boularbin",
          "image": "/assets/bestiaire/varietes/dofus-5983.webp"
        },
        {
          "name": "Ecaptif",
          "image": "/assets/bestiaire/varietes/dofus-5989.webp"
        },
        {
          "name": "Gentyran",
          "image": "/assets/bestiaire/varietes/dofus-5980.webp"
        },
        {
          "name": "Tambourreau",
          "image": "/assets/bestiaire/varietes/dofus-5978.webp"
        }
      ]
    },
    "famille-automates-des-brigandins": {
      "title": "Automates des Brigandins",
      "items": [
        {
          "name": "Malle Outillée",
          "image": "/assets/bestiaire/varietes/dofus-4559.webp"
        },
        {
          "name": "Robionicle",
          "image": "/assets/bestiaire/varietes/dofus-4560.webp"
        },
        {
          "name": "Robot Fléau",
          "image": "/assets/bestiaire/varietes/dofus-4558.webp"
        },
        {
          "name": "Robot Pousse-Pousse",
          "image": "/assets/bestiaire/varietes/dofus-4557.webp"
        },
        {"name":"Mallopiée l'Épineuse","image":"/assets/bestiaire/varietes/dofus-4559.webp"},
        {"name":"Robiolego l'Assemblé","image":"/assets/bestiaire/varietes/dofus-4560.webp"},
        {"name":"Robocoop l'Échangé","image":"/assets/bestiaire/varietes/dofus-4558.webp"}
      ]
    },
    "famille-bandits-d-amakna": {
      "title": "Bandits d'Amakna",
      "items": [
        {
          "name": "Bandit du clan des Roublards",
          "image": "/assets/bestiaire/varietes/dofus-155.webp"
        },
        {
          "name": "Bandit Manchot",
          "image": "/assets/bestiaire/varietes/dofus-466.webp"
        },
        {
          "name": "Boulanger Sombre",
          "image": "/assets/bestiaire/varietes/dofus-153.webp"
        },
        {
          "name": "Forgeron Sombre",
          "image": "/assets/bestiaire/varietes/dofus-119.webp"
        },
        {
          "name": "Krtek",
          "image": "/assets/bestiaire/varietes/dofus-2796.webp"
        },
        {
          "name": "Mineur Sombre",
          "image": "/assets/bestiaire/varietes/dofus-2796.webp"
        },
        {
          "name": "Mineur Sombre de Krtek",
          "image": "/assets/bestiaire/varietes/dofus-2796.webp"
        },
        {"name":"Bandapar l'Exclu","image":"/assets/bestiaire/varietes/dofus-466.webp"},
        {"name":"Bandson le Tonitruant","image":"/assets/bestiaire/varietes/dofus-2314.webp"},
        {"name":"Boudur le Raide","image":"/assets/bestiaire/varietes/dofus-153.webp"},
        {"name":"Forboyar l'Enigmatique","image":"/assets/bestiaire/varietes/dofus-119.webp"},
        {"name":"Minsinistre l'Elu","image":"/assets/bestiaire/varietes/dofus-2796.webp"}
      ]
    },
    "famille-bestioles-de-la-bourgade": {
      "title": "Bestioles de la Bourgade",
      "items": [
        {
          "name": "Chachachovage",
          "image": "/assets/bestiaire/varietes/dofus-2913.webp"
        },
        {
          "name": "Crabe Hijacob",
          "image": "/assets/bestiaire/varietes/dofus-2893.webp"
        },
        {
          "name": "Rat Bougri",
          "image": "/assets/bestiaire/varietes/dofus-2892.webp"
        }
      ]
    },
    "famille-betes-de-la-nuit": {
      "title": "Bêtes de la nuit",
      "items": [
        {
          "name": "Kwoan",
          "image": "/assets/bestiaire/varietes/dofus-154.webp"
        },
        {
          "name": "Maître Vampire",
          "image": "/assets/bestiaire/varietes/dofus-124.webp"
        },
        {
          "name": "Noeul",
          "image": "/assets/bestiaire/varietes/dofus-150.webp"
        },
        {
          "name": "Sousouris Grise",
          "image": "/assets/bestiaire/varietes/dofus-126.webp"
        },
        {
          "name": "Vampire",
          "image": "/assets/bestiaire/varietes/dofus-127.webp"
        },
        {"name":"Kwoanneur le Frimeur","image":"/assets/bestiaire/varietes/dofus-154.webp"},
        {"name":"Maître Amboat le Moqueur","image":"/assets/bestiaire/varietes/dofus-124.webp"},
        {"name":"Neufedur le Flottant","image":"/assets/bestiaire/varietes/dofus-150.webp"},
        {"name":"Sousourizoto le Collant","image":"/assets/bestiaire/varietes/dofus-126.webp"},
        {"name":"Tofumanchou l'Empereur","image":"/assets/bestiaire/varietes/dofus-2357.webp"},
        {"name":"Vampunor le Glacial","image":"/assets/bestiaire/varietes/dofus-127.webp"}
      ]
    },
    "famille-boufmouths": {
      "title": "Boufmouths",
      "items": [
        {
          "name": "Boufmouth",
          "image": "/assets/bestiaire/varietes/dofus-2850.webp"
        },
        {
          "name": "Boufmouth de guerre",
          "image": "/assets/bestiaire/varietes/dofus-2851.webp"
        },
        {
          "name": "Boufmouth légendaire",
          "image": "/assets/bestiaire/varietes/dofus-2852.webp"
        },
        {
          "name": "Bouftonmouth",
          "image": "/assets/bestiaire/varietes/dofus-2853.webp"
        }
      ]
    },
    "famille-brulames": {
      "title": "Brûlâmes",
      "items": [
        {
          "name": "Chause",
          "image": "/assets/bestiaire/varietes/dofus-4968.webp"
        },
        {
          "name": "Crâme",
          "image": "/assets/bestiaire/varietes/dofus-4972.webp"
        },
        {
          "name": "Ectorche",
          "image": "/assets/bestiaire/varietes/dofus-4969.webp"
        },
        {
          "name": "Esprigné",
          "image": "/assets/bestiaire/varietes/dofus-4970.webp"
        },
        {
          "name": "Feutôme",
          "image": "/assets/bestiaire/varietes/dofus-4971.webp"
        }
      ]
    },
    "famille-calcines": {
      "title": "Calcinés",
      "items": [
        {
          "name": "Hacharné",
          "image": "/assets/bestiaire/varietes/dofus-5103.webp"
        },
        {
          "name": "Halbardent",
          "image": "/assets/bestiaire/varietes/dofus-5105.webp"
        },
        {
          "name": "Klémort",
          "image": "/assets/bestiaire/varietes/dofus-5101.webp"
        },
        {
          "name": "Moribombe",
          "image": "/assets/bestiaire/varietes/dofus-5104.webp"
        },
        {
          "name": "Trépavois",
          "image": "/assets/bestiaire/varietes/dofus-5102.webp"
        }
      ]
    },
    "famille-champas": {
      "title": "Champas",
      "items": [
        {
          "name": "Champa Bleu",
          "image": "/assets/bestiaire/varietes/dofus-654.webp"
        },
        {
          "name": "Champa Marron",
          "image": "/assets/bestiaire/varietes/dofus-655.webp"
        },
        {
          "name": "Champa Rouge",
          "image": "/assets/bestiaire/varietes/dofus-653.webp"
        },
        {
          "name": "Champa Vert",
          "image": "/assets/bestiaire/varietes/dofus-652.webp"
        },
        {"name":"Chamdblé le Cultivé","image":"/assets/bestiaire/varietes/dofus-653.webp"},
        {"name":"Chamflay le Ballonné","image":"/assets/bestiaire/varietes/dofus-655.webp"},
        {"name":"Champayr le Disjoncté","image":"/assets/bestiaire/varietes/dofus-652.webp"},
        {"name":"Champayt l'Odorant","image":"/assets/bestiaire/varietes/dofus-654.webp"}
      ]
    },
    "famille-champignons-d-incarnam": {
      "title": "Champignons d'Incarnam",
      "items": [
        {
          "name": "Aminite",
          "image": "/assets/bestiaire/varietes/dofus-4107.webp"
        }
      ]
    },
    "famille-chapardams": {
      "title": "Chapardams",
      "items": [
        {
          "name": "Chakrobat",
          "image": "/assets/bestiaire/varietes/dofus-982.webp"
        },
        {
          "name": "Ronronchon",
          "image": "/assets/bestiaire/varietes/dofus-4105.webp"
        },
        {
          "name": "Tigrimas",
          "image": "/assets/bestiaire/varietes/dofus-4106.webp"
        }
      ]
    },
    "famille-chassouilleurs": {
      "title": "Chassouilleurs",
      "items": [
        {
          "name": "Brokouillon",
          "image": "/assets/bestiaire/varietes/dofus-4806.webp"
        },
        {
          "name": "Chevrotine",
          "image": "/assets/bestiaire/varietes/dofus-4805.webp"
        },
        {
          "name": "Crâmbo",
          "image": "/assets/bestiaire/varietes/dofus-4808.webp"
        },
        {
          "name": "Nemroz",
          "image": "/assets/bestiaire/varietes/dofus-4807.webp"
        },
        {
          "name": "Viandargh",
          "image": "/assets/bestiaire/varietes/dofus-4804.webp"
        }
      ]
    },
    "famille-chocomanciens": {
      "title": "Chocomanciens",
      "items": [
        {
          "name": "Cabosseur",
          "image": "/assets/bestiaire/varietes/dofus-5672.webp"
        },
        {
          "name": "Chocoligarque",
          "image": "/assets/bestiaire/varietes/dofus-5668.webp"
        },
        {
          "name": "Pralicienne",
          "image": "/assets/bestiaire/varietes/dofus-5670.webp"
        },
        {
          "name": "Températurge",
          "image": "/assets/bestiaire/varietes/dofus-5671.webp"
        },
        {
          "name": "Torréfactueur",
          "image": "/assets/bestiaire/varietes/dofus-5669.webp"
        }
      ]
    },
    "famille-clan-martegel": {
      "title": "Clan Martegel",
      "items": [
        {
          "name": "Barbélier",
          "image": "/assets/bestiaire/varietes/dofus-5316.webp"
        },
        {
          "name": "Boufbos",
          "image": "/assets/bestiaire/varietes/dofus-5315.webp"
        },
        {
          "name": "Kasrok",
          "image": "/assets/bestiaire/varietes/dofus-5317.webp"
        },
        {
          "name": "Tanklume",
          "image": "/assets/bestiaire/varietes/dofus-5314.webp"
        },
        {
          "name": "Vatenbière",
          "image": "/assets/bestiaire/varietes/dofus-5318.webp"
        }
      ]
    },
    "famille-colonie-du-magistral": {
      "title": "Colonie du Magistral",
      "items": [
        {
          "name": "Corailleur",
          "image": "/assets/bestiaire/varietes/dofus-1022.webp"
        },
        {
          "name": "Palmifleur Kouraçao",
          "image": "/assets/bestiaire/varietes/dofus-1064.webp"
        },
        {
          "name": "Palmifleur Malibout",
          "image": "/assets/bestiaire/varietes/dofus-1065.webp"
        },
        {
          "name": "Palmifleur Morito",
          "image": "/assets/bestiaire/varietes/dofus-1067.webp"
        },
        {
          "name": "Palmifleur Passaoh",
          "image": "/assets/bestiaire/varietes/dofus-1066.webp"
        },
        {"name":"Corboyard l'Enigmatique","image":"/assets/bestiaire/varietes/dofus-1022.webp"},
        {"name":"Cruskof le Rustre","image":"/assets/bestiaire/varietes/dofus-2559.webp"},
        {"name":"Crusmeyer le Pervers","image":"/assets/bestiaire/varietes/dofus-2560.webp"},
        {"name":"Crustensyl le Pragmatique","image":"/assets/bestiaire/varietes/dofus-2558.webp"},
        {"name":"Crustterus l'Organique","image":"/assets/bestiaire/varietes/dofus-2557.webp"},
        {"name":"Palmbytch la Bronzée","image":"/assets/bestiaire/varietes/dofus-1064.webp"},
        {"name":"Palmiche le Serein","image":"/assets/bestiaire/varietes/dofus-1067.webp"},
        {"name":"Palmiflette le Convivial","image":"/assets/bestiaire/varietes/dofus-1066.webp"},
        {"name":"Palmito le Menteur","image":"/assets/bestiaire/varietes/dofus-1065.webp"}
      ]
    },
    "famille-corrompus": {
      "title": "Corrompus",
      "items": [
        {
          "name": "Dolid",
          "image": "/assets/bestiaire/varietes/dofus-6028.webp"
        },
        {
          "name": "Gangredogue",
          "image": "/assets/bestiaire/varietes/dofus-6031.webp"
        },
        {
          "name": "Nheur'Gueule",
          "image": "/assets/bestiaire/varietes/dofus-6029.webp"
        },
        {
          "name": "Pistilangue",
          "image": "/assets/bestiaire/varietes/dofus-6027.webp"
        },
        {
          "name": "Tentaclaque",
          "image": "/assets/bestiaire/varietes/dofus-6030.webp"
        }
      ]
    },
    "famille-cour-sombre": {
      "title": "Cour Sombre",
      "items": [
        {
          "name": "Bourôliste",
          "image": "/assets/bestiaire/varietes/dofus-3749.webp"
        },
        {
          "name": "Doublure",
          "image": "/assets/bestiaire/varietes/dofus-3748.webp"
        },
        {
          "name": "Mâchassin",
          "image": "/assets/bestiaire/varietes/dofus-3746.webp"
        },
        {
          "name": "Magouille",
          "image": "/assets/bestiaire/varietes/dofus-3750.webp"
        },
        {
          "name": "Terristocrate",
          "image": "/assets/bestiaire/varietes/dofus-3747.webp"
        }
      ]
    },
    "famille-croquants": {
      "title": "Croquants",
      "items": [
        {
          "name": "Chocoskargo",
          "image": "/assets/bestiaire/varietes/dofus-5680.webp"
        },
        {
          "name": "Kakoalak",
          "image": "/assets/bestiaire/varietes/dofus-5677.webp"
        },
        {
          "name": "Kwakao",
          "image": "/assets/bestiaire/varietes/dofus-5681.webp"
        },
        {
          "name": "Mansocolat",
          "image": "/assets/bestiaire/varietes/dofus-5678.webp"
        }
      ]
    },
    "famille-cuirasses": {
      "title": "Cuirassés",
      "items": [
        {
          "name": "Cuirboule",
          "image": "/assets/bestiaire/varietes/dofus-3383.webp"
        },
        {
          "name": "Empaillé",
          "image": "/assets/bestiaire/varietes/dofus-3382.webp"
        },
        {
          "name": "Grodruche",
          "image": "/assets/bestiaire/varietes/dofus-3380.webp"
        },
        {
          "name": "Harrogant",
          "image": "/assets/bestiaire/varietes/dofus-3379.webp"
        },
        {
          "name": "Peunch",
          "image": "/assets/bestiaire/varietes/dofus-3381.webp"
        }
      ]
    },
    "famille-ecaflipuces": {
      "title": "Ecaflipuces",
      "items": [
        {
          "name": "Gériatique",
          "image": "/assets/bestiaire/varietes/dofus-4294.webp"
        },
        {
          "name": "Grath",
          "image": "/assets/bestiaire/varietes/dofus-4295.webp"
        },
        {
          "name": "Morcac",
          "image": "/assets/bestiaire/varietes/dofus-4292.webp"
        },
        {
          "name": "Pikbul",
          "image": "/assets/bestiaire/varietes/dofus-4293.webp"
        },
        {
          "name": "Pupuce",
          "image": "/assets/bestiaire/varietes/dofus-4291.webp"
        }
      ]
    },
    "famille-egares": {
      "title": "Égarés",
      "items": [
        {
          "name": "Brabuzar",
          "image": "/assets/bestiaire/varietes/dofus-3839.webp"
        },
        {
          "name": "Buboxor",
          "image": "/assets/bestiaire/varietes/dofus-3838.webp"
        },
        {
          "name": "Harpille",
          "image": "/assets/bestiaire/varietes/dofus-3837.webp"
        },
        {
          "name": "Ikargn",
          "image": "/assets/bestiaire/varietes/dofus-3834.webp"
        },
        {
          "name": "Méjaire",
          "image": "/assets/bestiaire/varietes/dofus-3836.webp"
        }
      ]
    },
    "famille-enutrofors": {
      "title": "Enutrofors",
      "items": [
        {
          "name": "Barbétoal",
          "image": "/assets/bestiaire/varietes/dofus-3654.webp"
        },
        {
          "name": "Kamasterisk",
          "image": "/assets/bestiaire/varietes/dofus-3653.webp"
        },
        {
          "name": "Lévitrof",
          "image": "/assets/bestiaire/varietes/dofus-3655.webp"
        },
        {
          "name": "Paspartou",
          "image": "/assets/bestiaire/varietes/dofus-3656.webp"
        },
        {
          "name": "Piloztère",
          "image": "/assets/bestiaire/varietes/dofus-3657.webp"
        }
      ]
    },
    "famille-epouvantises": {
      "title": "Épouvantises",
      "items": [
        {
          "name": "Cauchemarakne",
          "image": "/assets/bestiaire/varietes/dofus-3308.webp"
        },
        {
          "name": "Champêtrouille",
          "image": "/assets/bestiaire/varietes/dofus-3309.webp"
        },
        {
          "name": "Chauffe-Soutrille",
          "image": "/assets/bestiaire/varietes/dofus-3311.webp"
        },
        {
          "name": "Citwouille",
          "image": "/assets/bestiaire/varietes/dofus-207.webp"
        },
        {
          "name": "Dévhorreur",
          "image": "/assets/bestiaire/varietes/dofus-3307.webp"
        },
        {
          "name": "Lanverne",
          "image": "/assets/bestiaire/varietes/dofus-3310.webp"
        },
        {
          "name": "Malice",
          "image": "/assets/bestiaire/varietes/dofus-5377.webp"
        }
      ]
    },
    "famille-equipage-du-grolandais": {
      "title": "Équipage du Grolandais",
      "items": [
        {
          "name": "Fancrôme",
          "image": "/assets/bestiaire/varietes/dofus-2874.webp"
        },
        {
          "name": "Fantimonier",
          "image": "/assets/bestiaire/varietes/dofus-2881.webp"
        },
        {
          "name": "Fantomalamère",
          "image": "/assets/bestiaire/varietes/dofus-2875.webp"
        },
        {
          "name": "Fantômat",
          "image": "/assets/bestiaire/varietes/dofus-2880.webp"
        },
        {
          "name": "Harpirate",
          "image": "/assets/bestiaire/varietes/dofus-2878.webp"
        },
        {
          "name": "Vigie pirate",
          "image": "/assets/bestiaire/varietes/dofus-2876.webp"
        }
      ]
    },
    "famille-fantomes-de-brakmar": {
      "title": "Fantômes de Brâkmar",
      "items": [
        {
          "name": "Fantôme Apero",
          "image": "/assets/bestiaire/varietes/dofus-932.webp"
        },
        {
          "name": "Fantôme Aux Plates",
          "image": "/assets/bestiaire/varietes/dofus-378.webp"
        },
        {
          "name": "Fantôme Égérie",
          "image": "/assets/bestiaire/varietes/dofus-379.webp"
        },
        {
          "name": "Fantôme Hicide",
          "image": "/assets/bestiaire/varietes/dofus-380.webp"
        },
        {"name":"Fandanleuil le Précis","image":"/assets/bestiaire/varietes/dofus-378.webp"},
        {"name":"Fanlabiz le Véloce","image":"/assets/bestiaire/varietes/dofus-932.webp"},
        {"name":"Fantoch le Pantin","image":"/assets/bestiaire/varietes/dofus-380.webp"},
        {"name":"Fantrask la Rêveuse","image":"/assets/bestiaire/varietes/dofus-379.webp"}
      ]
    },
    "famille-faune-des-pins-perdus": {
      "title": "Faune des Pins Perdus",
      "items": [
        {
          "name": "Écumouth",
          "image": "/assets/bestiaire/varietes/dofus-2859.webp"
        },
        {
          "name": "Kaniglou",
          "image": "/assets/bestiaire/varietes/dofus-2847.webp"
        },
        {
          "name": "Smilomouth",
          "image": "/assets/bestiaire/varietes/dofus-2860.webp"
        }
      ]
    },
    "famille-feux-spirituels": {
      "title": "Feux spirituels",
      "items": [
        {
          "name": "Feu de Joie",
          "image": "/assets/bestiaire/varietes/dofus-3271.webp"
        },
        {
          "name": "Feu Follet",
          "image": "/assets/bestiaire/varietes/dofus-3273.webp"
        },
        {
          "name": "Feu Furieux",
          "image": "/assets/bestiaire/varietes/dofus-3272.webp"
        },
        {
          "name": "Feu Vif",
          "image": "/assets/bestiaire/varietes/dofus-3270.webp"
        }
      ]
    },
    "famille-firefoux": {
      "title": "Firefoux",
      "items": [
        {
          "name": "Boumbardier",
          "image": "/assets/bestiaire/varietes/dofus-6253.webp"
        },
        {
          "name": "Crachefoux",
          "image": "/assets/bestiaire/varietes/dofus-6251.webp"
        },
        {
          "name": "Founamboul",
          "image": "/assets/bestiaire/varietes/dofus-6255.webp"
        },
        {
          "name": "Pétartifoux",
          "image": "/assets/bestiaire/varietes/dofus-6254.webp"
        },
        {
          "name": "Rouquette",
          "image": "/assets/bestiaire/varietes/dofus-6252.webp"
        },
        {"name":"Bigbadaboum l'Élémentaire","image":"/assets/bestiaire/varietes/dofus-6253.webp"},
        {"name":"Crachefouxtre le Surpris","image":"/assets/bestiaire/varietes/dofus-6251.webp"},
        {"name":"Pétarfoutu le Mouillé","image":"/assets/bestiaire/varietes/dofus-6254.webp"},
        {"name":"Tronquette la Réduite","image":"/assets/bestiaire/varietes/dofus-6252.webp"}
      ]
    },
    "famille-florifaune-obscure": {
      "title": "Florifaune obscure",
      "items": [
        {
          "name": "Abrakleur Sombre",
          "image": "/assets/bestiaire/varietes/dofus-1077.webp"
        },
        {
          "name": "Brouture",
          "image": "/assets/bestiaire/varietes/dofus-1073.webp"
        },
        {
          "name": "Chiendent",
          "image": "/assets/bestiaire/varietes/dofus-1076.webp"
        },
        {
          "name": "Fécorce",
          "image": "/assets/bestiaire/varietes/dofus-1075.webp"
        },
        {
          "name": "Floribonde",
          "image": "/assets/bestiaire/varietes/dofus-1029.webp"
        },
        {
          "name": "Nerbe",
          "image": "/assets/bestiaire/varietes/dofus-1074.webp"
        },
        {"name":"Abrakine le Sombre","image":"/assets/bestiaire/varietes/dofus-1077.webp"},
        {"name":"Bitoven le Musicien","image":"/assets/bestiaire/varietes/dofus-2546.webp"},
        {"name":"Brouste l'Humiliant","image":"/assets/bestiaire/varietes/dofus-1073.webp"},
        {"name":"Chiendanlémin l'Illusionniste","image":"/assets/bestiaire/varietes/dofus-1076.webp"},
        {"name":"Ecorfé la Vive","image":"/assets/bestiaire/varietes/dofus-1075.webp"},
        {"name":"Floanna la Blonde","image":"/assets/bestiaire/varietes/dofus-1029.webp"},
        {"name":"Nerdeubeu le Flagellant","image":"/assets/bestiaire/varietes/dofus-1074.webp"}
      ]
    },
    "famille-fungus": {
      "title": "Fungus",
      "items": [
        {
          "name": "Champ à Gnons",
          "image": "/assets/bestiaire/varietes/dofus-1158.webp"
        },
        {
          "name": "Champaknyde",
          "image": "/assets/bestiaire/varietes/dofus-1154.webp"
        },
        {
          "name": "Champbis",
          "image": "/assets/bestiaire/varietes/dofus-1157.webp"
        },
        {
          "name": "Champmane",
          "image": "/assets/bestiaire/varietes/dofus-1156.webp"
        },
        {
          "name": "Champodonte",
          "image": "/assets/bestiaire/varietes/dofus-1155.webp"
        },
        {
          "name": "Tromperelle",
          "image": "/assets/bestiaire/varietes/dofus-1153.webp"
        },
        {"name":"Chamilero le Malchanceux","image":"/assets/bestiaire/varietes/dofus-1154.webp"},
        {"name":"Chamoute le Duveteux","image":"/assets/bestiaire/varietes/dofus-1155.webp"},
        {"name":"Champmé le Méchant","image":"/assets/bestiaire/varietes/dofus-1156.webp"},
        {"name":"Champolyon le Polyglotte","image":"/assets/bestiaire/varietes/dofus-1158.webp"},
        {"name":"Champoul l'Illuminé","image":"/assets/bestiaire/varietes/dofus-1157.webp"},
        {"name":"Tromplamor le Survivant","image":"/assets/bestiaire/varietes/dofus-1153.webp"}
      ]
    },
    "famille-gang-de-sphincter-cell": {
      "title": "Gang de Sphincter Cell",
      "items": [
        {
          "name": "Ramane",
          "image": "/assets/bestiaire/varietes/dofus-3205.webp"
        },
        {
          "name": "Rat Botteur",
          "image": "/assets/bestiaire/varietes/dofus-3352.webp"
        },
        {
          "name": "Rat Caille",
          "image": "/assets/bestiaire/varietes/dofus-3351.webp"
        },
        {
          "name": "Rat Colleur",
          "image": "/assets/bestiaire/varietes/dofus-3348.webp"
        },
        {
          "name": "Rat Fraîchi",
          "image": "/assets/bestiaire/varietes/dofus-3350.webp"
        },
        {
          "name": "Rat Goûtant",
          "image": "/assets/bestiaire/varietes/dofus-475.webp"
        },
        {
          "name": "Rat Masseur",
          "image": "/assets/bestiaire/varietes/dofus-3347.webp"
        },
        {
          "name": "Rat Pine",
          "image": "/assets/bestiaire/varietes/dofus-4825.webp"
        }
      ]
    },
    "famille-gelees": {
      "title": "Gelées",
      "items": [
        {
          "name": "Gelée Bleuet",
          "image": "/assets/bestiaire/varietes/dofus-55.webp"
        },
        {
          "name": "Gelée Citron",
          "image": "/assets/bestiaire/varietes/dofus-429.webp"
        },
        {
          "name": "Gelée Fraise",
          "image": "/assets/bestiaire/varietes/dofus-57.webp"
        },
        {
          "name": "Gelée Menthe",
          "image": "/assets/bestiaire/varietes/dofus-56.webp"
        },
        {"name":"Gelanal le Huileux","image":"/assets/bestiaire/varietes/dofus-55.webp"},
        {"name":"Gelaviv le Glaçon","image":"/assets/bestiaire/varietes/dofus-57.webp"},
        {"name":"Geloliaine l'Aérien","image":"/assets/bestiaire/varietes/dofus-56.webp"}
      ]
    },
    "famille-gloots": {
      "title": "Gloots",
      "items": [
        {
          "name": "Grand Splatch",
          "image": "/assets/bestiaire/varietes/dofus-4110.webp"
        },
        {
          "name": "Petit Gloot",
          "image": "/assets/bestiaire/varietes/dofus-4109.webp"
        },
        {
          "name": "Plikplok",
          "image": "/assets/bestiaire/varietes/dofus-4108.webp"
        }
      ]
    },
    "famille-grand-jeu": {
      "title": "Grand Jeu",
      "items": [
        {
          "name": "Cavalier Chanceux",
          "image": "/assets/bestiaire/varietes/dofus-4284.webp"
        },
        {
          "name": "Chazino",
          "image": "/assets/bestiaire/varietes/dofus-4362.webp"
        },
        {
          "name": "Dame du Hasard",
          "image": "/assets/bestiaire/varietes/dofus-4286.webp"
        },
        {
          "name": "Roi Joueur",
          "image": "/assets/bestiaire/varietes/dofus-4287.webp"
        },
        {
          "name": "Soldat de Fortune",
          "image": "/assets/bestiaire/varietes/dofus-4283.webp"
        },
        {
          "name": "Valet Veinard",
          "image": "/assets/bestiaire/varietes/dofus-4285.webp"
        }
      ]
    },
    "famille-herboricoles": {
      "title": "Herboricoles",
      "items": [
        {
          "name": "Kido",
          "image": "/assets/bestiaire/varietes/dofus-1069.webp"
        },
        {
          "name": "Kilibriss",
          "image": "/assets/bestiaire/varietes/dofus-1070.webp"
        },
        {"name":"Craquetou le Fissuré","image":"/assets/bestiaire/varietes/dofus-2556.webp"},
        {"name":"Crathdogue le Cruel","image":"/assets/bestiaire/varietes/dofus-2561.webp"},
        {"name":"Kido l'Âtre","image":"/assets/bestiaire/varietes/dofus-1069.webp"},
        {"name":"Kilimanj'haro le Grimpeur","image":"/assets/bestiaire/varietes/dofus-1070.webp"},
        {"name":"Mufguedin le Suprême","image":"/assets/bestiaire/varietes/dofus-2580.webp"},
        {"name":"Toufou le Benêt","image":"/assets/bestiaire/varietes/dofus-2547.webp"}
      ]
    },
    "famille-hordemons": {
      "title": "Hordémons",
      "items": [
        {
          "name": "Seith",
          "image": "/assets/bestiaire/varietes/dofus-3843.webp"
        },
        {
          "name": "Soissanth",
          "image": "/assets/bestiaire/varietes/dofus-3844.webp"
        },
        {
          "name": "Trantroa",
          "image": "/assets/bestiaire/varietes/dofus-3842.webp"
        },
        {
          "name": "Trezz",
          "image": "/assets/bestiaire/varietes/dofus-3840.webp"
        },
        {
          "name": "Vindeux",
          "image": "/assets/bestiaire/varietes/dofus-3841.webp"
        }
      ]
    },
    "famille-kabombz": {
      "title": "Kabombz",
      "items": [
        {
          "name": "Balebz",
          "image": "/assets/bestiaire/varietes/dofus-8048.webp"
        },
        {
          "name": "Kamikabz",
          "image": "/assets/bestiaire/varietes/dofus-8050.webp"
        },
        {
          "name": "Quadrabz",
          "image": "/assets/bestiaire/varietes/dofus-8051.webp"
        },
        {
          "name": "Toubibz",
          "image": "/assets/bestiaire/varietes/dofus-8049.webp"
        }
      ]
    },
    "famille-kanigs-des-dents-de-pierre": {
      "title": "Kanigs des Dents de Pierre",
      "items": [
        {
          "name": "Alhyène",
          "image": "/assets/bestiaire/varietes/dofus-3558.webp"
        },
        {
          "name": "Félygiène",
          "image": "/assets/bestiaire/varietes/dofus-3559.webp"
        },
        {
          "name": "Kaniblou",
          "image": "/assets/bestiaire/varietes/dofus-3561.webp"
        },
        {
          "name": "Kanihilan",
          "image": "/assets/bestiaire/varietes/dofus-3557.webp"
        },
        {
          "name": "Orfélin",
          "image": "/assets/bestiaire/varietes/dofus-3562.webp"
        },
        {
          "name": "Panthègros",
          "image": "/assets/bestiaire/varietes/dofus-3560.webp"
        },
        {"name":"Alhoui le Répondeur","image":"/assets/bestiaire/varietes/dofus-3558.webp"},
        {"name":"Félyssion la Gourmande","image":"/assets/bestiaire/varietes/dofus-3559.webp"},
        {"name":"Kanibière l'Encordée","image":"/assets/bestiaire/varietes/dofus-3561.webp"},
        {"name":"Orfélyre le Charmeur","image":"/assets/bestiaire/varietes/dofus-3562.webp"},
        {"name":"Pantacour le Long","image":"/assets/bestiaire/varietes/dofus-3560.webp"}
      ]
    },
    "famille-kannibouls-de-moon": {
      "title": "Kannibouls de Moon",
      "items": [
        {
          "name": "Kanniboul Ark",
          "image": "/assets/bestiaire/varietes/dofus-211.webp"
        },
        {
          "name": "Kanniboul Eth",
          "image": "/assets/bestiaire/varietes/dofus-212.webp"
        },
        {
          "name": "Kanniboul Jav",
          "image": "/assets/bestiaire/varietes/dofus-213.webp"
        },
        {
          "name": "Kanniboul Sarbak",
          "image": "/assets/bestiaire/varietes/dofus-214.webp"
        },
        {
          "name": "Kanniboul Tam",
          "image": "/assets/bestiaire/varietes/dofus-4151.webp"
        },
        {"name":"Kannémik le Maigre","image":"/assets/bestiaire/varietes/dofus-214.webp"},
        {"name":"Kannibal le Lecteur","image":"/assets/bestiaire/varietes/dofus-211.webp"},
        {"name":"Kannisterik le Forcené","image":"/assets/bestiaire/varietes/dofus-212.webp"},
        {"name":"Kapota la Fraise","image":"/assets/bestiaire/varietes/dofus-213.webp"}
      ]
    },
    "famille-koffrefors": {
      "title": "Koffrefors",
      "items": [
        {
          "name": "Berserkoffre",
          "image": "/assets/bestiaire/varietes/dofus-3666.webp"
        },
        {
          "name": "Boursoin",
          "image": "/assets/bestiaire/varietes/dofus-3663.webp"
        },
        {
          "name": "Mimikado",
          "image": "/assets/bestiaire/varietes/dofus-3664.webp"
        },
        {
          "name": "Précieux",
          "image": "/assets/bestiaire/varietes/dofus-3667.webp"
        },
        {
          "name": "Trésantène",
          "image": "/assets/bestiaire/varietes/dofus-3665.webp"
        }
      ]
    },
    "famille-kozaru": {
      "title": "Kozaru",
      "items": [
        {
          "name": "Fangshu",
          "image": "/assets/bestiaire/varietes/dofus-6216.webp"
        },
        {
          "name": "Ino-Naru",
          "image": "/assets/bestiaire/varietes/dofus-6214.webp"
        },
        {
          "name": "Kurookin",
          "image": "/assets/bestiaire/varietes/dofus-6215.webp"
        },
        {
          "name": "Lichangoro",
          "image": "/assets/bestiaire/varietes/dofus-6217.webp"
        },
        {
          "name": "Uchiwang",
          "image": "/assets/bestiaire/varietes/dofus-6213.webp"
        },
        {"name":"Fangshui la Dysorthographiée","image":"/assets/bestiaire/varietes/dofus-6216.webp"},
        {"name":"Inopenope le Négatif","image":"/assets/bestiaire/varietes/dofus-6214.webp"},
        {"name":"Lichangora l'Immaculée","image":"/assets/bestiaire/varietes/dofus-6217.webp"},
        {"name":"Rooroku l'Imposant","image":"/assets/bestiaire/varietes/dofus-6215.webp"}
      ]
    },
    "famille-krobes": {
      "title": "Krobes",
      "items": [
        {
          "name": "Bacterrib",
          "image": "/assets/bestiaire/varietes/dofus-3825.webp"
        },
        {
          "name": "Pataugerme",
          "image": "/assets/bestiaire/varietes/dofus-3827.webp"
        },
        {
          "name": "Tabacille",
          "image": "/assets/bestiaire/varietes/dofus-3823.webp"
        },
        {
          "name": "Verminocule",
          "image": "/assets/bestiaire/varietes/dofus-3824.webp"
        },
        {
          "name": "Virustine",
          "image": "/assets/bestiaire/varietes/dofus-3826.webp"
        }
      ]
    },
    "famille-krokilles": {
      "title": "Krokilles",
      "items": [
        {
          "name": "Krokille Juvénile Boueuse",
          "image": "/assets/bestiaire/varietes/dofus-3146.webp"
        },
        {
          "name": "Krokille Juvénile Crue",
          "image": "/assets/bestiaire/varietes/dofus-3144.webp"
        },
        {
          "name": "Krokille Juvénile Humide",
          "image": "/assets/bestiaire/varietes/dofus-3148.webp"
        },
        {
          "name": "Krokille Juvénile Incandescente",
          "image": "/assets/bestiaire/varietes/dofus-3147.webp"
        },
        {
          "name": "Krokille Juvénile Insipide",
          "image": "/assets/bestiaire/varietes/dofus-3145.webp"
        },
        {
          "name": "Krokille Juvénile Sèche",
          "image": "/assets/bestiaire/varietes/dofus-3149.webp"
        },
        {
          "name": "Krokille Novice Boueuse",
          "image": "/assets/bestiaire/varietes/dofus-3151.webp"
        },
        {
          "name": "Krokille Novice Crue",
          "image": "/assets/bestiaire/varietes/dofus-3144.webp"
        },
        {
          "name": "Krokille Novice Humide",
          "image": "/assets/bestiaire/varietes/dofus-3153.webp"
        },
        {
          "name": "Krokille Novice Incandescente",
          "image": "/assets/bestiaire/varietes/dofus-3152.webp"
        },
        {
          "name": "Krokille Novice Insipide",
          "image": "/assets/bestiaire/varietes/dofus-3150.webp"
        },
        {
          "name": "Krokille Novice Sèche",
          "image": "/assets/bestiaire/varietes/dofus-3154.webp"
        },
        {
          "name": "Krokille Mature Boueuse",
          "image": "/assets/bestiaire/varietes/dofus-3156.webp"
        },
        {
          "name": "Krokille Mature Crue",
          "image": "/assets/bestiaire/varietes/dofus-3144.webp"
        },
        {
          "name": "Krokille Mature Humide",
          "image": "/assets/bestiaire/varietes/dofus-3158.webp"
        },
        {
          "name": "Krokille Mature Incandescente",
          "image": "/assets/bestiaire/varietes/dofus-3157.webp"
        },
        {
          "name": "Krokille Mature Insipide",
          "image": "/assets/bestiaire/varietes/dofus-3155.webp"
        },
        {
          "name": "Krokille Mature Sèche",
          "image": "/assets/bestiaire/varietes/dofus-3159.webp"
        },
        {
          "name": "Krokille Vénérable Boueuse",
          "image": "/assets/bestiaire/varietes/dofus-3161.webp"
        },
        {
          "name": "Krokille Vénérable Crue",
          "image": "/assets/bestiaire/varietes/dofus-3144.webp"
        },
        {
          "name": "Krokille Vénérable Humide",
          "image": "/assets/bestiaire/varietes/dofus-3163.webp"
        },
        {
          "name": "Krokille Vénérable Incandescente",
          "image": "/assets/bestiaire/varietes/dofus-3162.webp"
        },
        {
          "name": "Krokille Vénérable Insipide",
          "image": "/assets/bestiaire/varietes/dofus-3160.webp"
        },
        {
          "name": "Krokille Vénérable Sèche",
          "image": "/assets/bestiaire/varietes/dofus-3164.webp"
        },
        {"name":"Krokage la Vorace","image":"/assets/bestiaire/varietes/dofus-3161.webp"},
        {"name":"Krokblanche l'Immaculée","image":"/assets/bestiaire/varietes/dofus-3154.webp"},
        {"name":"Krokcinelle la Tâchetée","image":"/assets/bestiaire/varietes/dofus-3147.webp"},
        {"name":"Krokée l'Entamée","image":"/assets/bestiaire/varietes/dofus-3150.webp"},
        {"name":"Krokenjambe la Tombeuse","image":"/assets/bestiaire/varietes/dofus-3151.webp"},
        {"name":"Krokette la Croustillante","image":"/assets/bestiaire/varietes/dofus-3146.webp"},
        {"name":"Krokikrisp la Céréalière","image":"/assets/bestiaire/varietes/dofus-3145.webp"},
        {"name":"Krokillage la Marine","image":"/assets/bestiaire/varietes/dofus-3148.webp"},
        {"name":"Krokillagée la Sage","image":"/assets/bestiaire/varietes/dofus-3163.webp"},
        {"name":"Krokine l'Allumeuse","image":"/assets/bestiaire/varietes/dofus-3157.webp"},
        {"name":"Krokis l'Esquissée","image":"/assets/bestiaire/varietes/dofus-3149.webp"},
        {"name":"Kroknemboure la Mousseuse","image":"/assets/bestiaire/varietes/dofus-3158.webp"},
        {"name":"Krokobure la Maudite","image":"/assets/bestiaire/varietes/dofus-3160.webp"},
        {"name":"Krokotte la Minutée","image":"/assets/bestiaire/varietes/dofus-3152.webp"},
        {"name":"Krokpit la Pilotée","image":"/assets/bestiaire/varietes/dofus-3159.webp"},
        {"name":"Krokrane la Distordue","image":"/assets/bestiaire/varietes/dofus-3164.webp"},
        {"name":"Krokrodaille la Mordante","image":"/assets/bestiaire/varietes/dofus-3156.webp"},
        {"name":"Kroktail la Désaltérante","image":"/assets/bestiaire/varietes/dofus-3153.webp"},
        {"name":"Krokue la Trompée","image":"/assets/bestiaire/varietes/dofus-3155.webp"},
        {"name":"Krokuite la Calcinée","image":"/assets/bestiaire/varietes/dofus-3162.webp"}
      ]
    },



    "famille-kwaks": {
      "title": "Kwaks",
      "items": [
        {
          "name": "Bwak de Flamme",
          "image": "/assets/bestiaire/varietes/dofus-3283.webp"
        },
        {
          "name": "Bwak de Glace",
          "image": "/assets/bestiaire/varietes/dofus-3282.webp"
        },
        {
          "name": "Bwak de Terre",
          "image": "/assets/bestiaire/varietes/dofus-3284.webp"
        },
        {
          "name": "Bwak de Vent",
          "image": "/assets/bestiaire/varietes/dofus-3281.webp"
        },
        {
          "name": "Kwak de Flamme",
          "image": "/assets/bestiaire/varietes/dofus-83.webp"
        },
        {
          "name": "Kwak de Glace",
          "image": "/assets/bestiaire/varietes/dofus-84.webp"
        },
        {
          "name": "Kwak de Terre",
          "image": "/assets/bestiaire/varietes/dofus-235.webp"
        },
        {
          "name": "Kwak de Vent",
          "image": "/assets/bestiaire/varietes/dofus-81.webp"
        },
        {
          "name": "Kwakere de Flamme",
          "image": "/assets/bestiaire/varietes/dofus-269.webp"
        },
        {
          "name": "Kwakere de Glace",
          "image": "/assets/bestiaire/varietes/dofus-271.webp"
        },
        {
          "name": "Kwakere de Terre",
          "image": "/assets/bestiaire/varietes/dofus-270.webp"
        },
        {
          "name": "Kwakere de Vent",
          "image": "/assets/bestiaire/varietes/dofus-272.webp"
        },
        {"name":"Kwakamole l'Appétissant","image":"/assets/bestiaire/varietes/dofus-235.webp"},
        {"name":"Kwaké le Piraté","image":"/assets/bestiaire/varietes/dofus-81.webp"},
        {"name":"Kwakolak le Chocolaté","image":"/assets/bestiaire/varietes/dofus-83.webp"},
        {"name":"Kwakwatique le Trempé","image":"/assets/bestiaire/varietes/dofus-84.webp"}
      ]
    },
    "famille-kwapa": {
      "title": "Kwapa",
      "items": [
        {
          "name": "Akakwa",
          "image": "/assets/bestiaire/varietes/dofus-6230.webp"
        },
        {
          "name": "Betto",
          "image": "/assets/bestiaire/varietes/dofus-6231.webp"
        },
        {
          "name": "Kokom",
          "image": "/assets/bestiaire/varietes/dofus-6229.webp"
        },
        {
          "name": "Kwamouraï",
          "image": "/assets/bestiaire/varietes/dofus-6247.webp"
        },
        {
          "name": "Sarkapwane",
          "image": "/assets/bestiaire/varietes/dofus-6203.webp"
        },
        {"name":"Akaka le Souillé","image":"/assets/bestiaire/varietes/dofus-6230.webp"},
        {"name":"Bebetto l'Intellectuel","image":"/assets/bestiaire/varietes/dofus-6231.webp"},
        {"name":"Koko la Violente","image":"/assets/bestiaire/varietes/dofus-6229.webp"},
        {"name":"Sarkastik l'Incompris","image":"/assets/bestiaire/varietes/dofus-6203.webp"}
      ]
    },
    "famille-magik-riktus": {
      "title": "Magik Riktus",
      "items": [
        {
          "name": "Bozoteur",
          "image": "/assets/bestiaire/varietes/dofus-4861.webp"
        },
        {
          "name": "Graboule",
          "image": "/assets/bestiaire/varietes/dofus-4865.webp"
        },
        {
          "name": "Pirolienne",
          "image": "/assets/bestiaire/varietes/dofus-4863.webp"
        },
        {
          "name": "Roukouto",
          "image": "/assets/bestiaire/varietes/dofus-4864.webp"
        },
        {
          "name": "Tivelo",
          "image": "/assets/bestiaire/varietes/dofus-4862.webp"
        }
      ]
    },
    "famille-maison-fantome": {
      "title": "Maison Fantôme",
      "items": [
        {
          "name": "Boostache Prépubère",
          "image": "/assets/bestiaire/varietes/dofus-3235.webp"
        }
      ]
    },
    "famille-malveilleurs": {
      "title": "Malveilleurs",
      "items": [
        {
          "name": "Elsoummo",
          "image": "/assets/bestiaire/varietes/dofus-3734.webp"
        },
        {
          "name": "Kartouche",
          "image": "/assets/bestiaire/varietes/dofus-3731.webp"
        },
        {
          "name": "Milimaître",
          "image": "/assets/bestiaire/varietes/dofus-3730.webp"
        },
        {
          "name": "Sramouraï",
          "image": "/assets/bestiaire/varietes/dofus-3732.webp"
        },
        {
          "name": "Tromblion",
          "image": "/assets/bestiaire/varietes/dofus-3733.webp"
        }
      ]
    },
    "famille-marteaux-aigris": {
      "title": "Marteaux-Aigris",
      "items": [
        {
          "name": "Blindur",
          "image": "/assets/bestiaire/varietes/dofus-7214.webp"
        },
        {
          "name": "Boufronde",
          "image": "/assets/bestiaire/varietes/dofus-7217.webp"
        },
        {
          "name": "Marthos",
          "image": "/assets/bestiaire/varietes/dofus-7215.webp"
        },
        {
          "name": "Sanglirok",
          "image": "/assets/bestiaire/varietes/dofus-7218.webp"
        },
        {
          "name": "Serpyn",
          "image": "/assets/bestiaire/varietes/dofus-7216.webp"
        }
      ]
    },
    "famille-matougarous": {
      "title": "Matougarous",
      "items": [
        {
          "name": "Chacrebleu",
          "image": "/assets/bestiaire/varietes/dofus-4297.webp"
        },
        {
          "name": "Chakaroze",
          "image": "/assets/bestiaire/varietes/dofus-4300.webp"
        },
        {
          "name": "Chakichan",
          "image": "/assets/bestiaire/varietes/dofus-4298.webp"
        },
        {
          "name": "Chargus",
          "image": "/assets/bestiaire/varietes/dofus-4299.webp"
        },
        {
          "name": "Chasquatch",
          "image": "/assets/bestiaire/varietes/dofus-4296.webp"
        }
      ]
    },
    "famille-maudits": {
      "title": "Maudits",
      "items": [
        {
          "name": "Bandleth",
          "image": "/assets/bestiaire/varietes/dofus-4740.webp"
        },
        {
          "name": "Chakanoubis",
          "image": "/assets/bestiaire/varietes/dofus-4739.webp"
        },
        {
          "name": "Griffotep",
          "image": "/assets/bestiaire/varietes/dofus-4743.webp"
        },
        {
          "name": "Momistik",
          "image": "/assets/bestiaire/varietes/dofus-4741.webp"
        }
      ]
    },
    "famille-melomaniaques": {
      "title": "Mélomaniaques",
      "items": [
        {
          "name": "Diamantine",
          "image": "/assets/bestiaire/varietes/dofus-681.webp"
        },
        {
          "name": "Émeraude",
          "image": "/assets/bestiaire/varietes/dofus-673.webp"
        },
        {
          "name": "Poupée Affamée",
          "image": "/assets/bestiaire/varietes/dofus-674.webp"
        },
        {
          "name": "Poupée Émeraude",
          "image": "/assets/bestiaire/varietes/dofus-674.webp"
        },
        {
          "name": "Rubise",
          "image": "/assets/bestiaire/varietes/dofus-677.webp"
        },
        {
          "name": "Saphira",
          "image": "/assets/bestiaire/varietes/dofus-675.webp"
        }
      ]
    },
    "famille-mercemers": {
      "title": "Mercemers",
      "items": [
        {
          "name": "Cyclophandre",
          "image": "/assets/bestiaire/varietes/dofus-3544.webp"
        },
        {
          "name": "Eskoglyphe",
          "image": "/assets/bestiaire/varietes/dofus-3543.webp"
        },
        {
          "name": "Harpo",
          "image": "/assets/bestiaire/varietes/dofus-3538.webp"
        },
        {
          "name": "Krabouilleur",
          "image": "/assets/bestiaire/varietes/dofus-3542.webp"
        },
        {
          "name": "Pikoleur",
          "image": "/assets/bestiaire/varietes/dofus-3535.webp"
        }
      ]
    },
    "famille-minos": {
      "title": "Minos",
      "items": [
        {
          "name": "Déminoboule",
          "image": "/assets/bestiaire/varietes/dofus-832.webp"
        },
        {
          "name": "Gamino",
          "image": "/assets/bestiaire/varietes/dofus-668.webp"
        },
        {
          "name": "Kraméléhon",
          "image": "/assets/bestiaire/varietes/dofus-836.webp"
        },
        {
          "name": "Mandrine",
          "image": "/assets/bestiaire/varietes/dofus-835.webp"
        },
        {
          "name": "Minoskito",
          "image": "/assets/bestiaire/varietes/dofus-834.webp"
        },
        {
          "name": "Mominotor",
          "image": "/assets/bestiaire/varietes/dofus-831.webp"
        },
        {
          "name": "Scaratos",
          "image": "/assets/bestiaire/varietes/dofus-830.webp"
        },
        {
          "name": "Serpiplume",
          "image": "/assets/bestiaire/varietes/dofus-829.webp"
        },
        {"name":"Germinol l'Indigent","image":"/assets/bestiaire/varietes/dofus-668.webp"},
        {"name":"Krapahut le Randonneur","image":"/assets/bestiaire/varietes/dofus-836.webp"},
        {"name":"Mandalo l'Aqueuse","image":"/assets/bestiaire/varietes/dofus-835.webp"},
        {"name":"Minoskour le Sauveur","image":"/assets/bestiaire/varietes/dofus-834.webp"},
        {"name":"Scaratyn l'Huître","image":"/assets/bestiaire/varietes/dofus-830.webp"},
        {"name":"Serpistule le Purulent","image":"/assets/bestiaire/varietes/dofus-829.webp"}
      ]
    },
    "famille-misereux": {
      "title": "Miséreux",
      "items": [
        {
          "name": "Dawaj",
          "image": "/assets/bestiaire/varietes/dofus-5995.webp"
        },
        {
          "name": "Désosseur",
          "image": "/assets/bestiaire/varietes/dofus-5993.webp"
        },
        {
          "name": "Ferrailleur",
          "image": "/assets/bestiaire/varietes/dofus-5991.webp"
        },
        {
          "name": "Krèvladal",
          "image": "/assets/bestiaire/varietes/dofus-5992.webp"
        },
        {
          "name": "Skentu",
          "image": "/assets/bestiaire/varietes/dofus-5994.webp"
        }
      ]
    },
    "famille-monstres-de-l-ile-de-kartonpath": {
      "title": "Monstres de l'île de Kartonpath",
      "items": [
        {
          "name": "Bouledogre",
          "image": "/assets/bestiaire/varietes/dofus-3487.webp"
        },
        {
          "name": "Dramak",
          "image": "/assets/bestiaire/varietes/dofus-3482.webp"
        },
        {
          "name": "Gobvious",
          "image": "/assets/bestiaire/varietes/dofus-3486.webp"
        },
        {
          "name": "Molette",
          "image": "/assets/bestiaire/varietes/dofus-3485.webp"
        },
        {
          "name": "Rhinoféroce",
          "image": "/assets/bestiaire/varietes/dofus-3484.webp"
        }
      ]
    },
    "famille-monstres-de-la-jungle-interdite": {
      "title": "Monstres de la Jungle Interdite",
      "items": [
        {
          "name": "Domoizelle",
          "image": "/assets/bestiaire/varietes/dofus-4163.webp"
        },
        {
          "name": "Fourbasse",
          "image": "/assets/bestiaire/varietes/dofus-217.webp"
        },
        {
          "name": "Gloutovore",
          "image": "/assets/bestiaire/varietes/dofus-216.webp"
        },
        {
          "name": "Trukikol",
          "image": "/assets/bestiaire/varietes/dofus-215.webp"
        },
        {"name":"Fourapin le Chaud","image":"/assets/bestiaire/varietes/dofus-217.webp"},
        {"name":"Gloubibou le Gars","image":"/assets/bestiaire/varietes/dofus-216.webp"},
        {"name":"Trukul le Lent","image":"/assets/bestiaire/varietes/dofus-215.webp"}
      ]
    },
    "famille-monstres-de-la-taiga-de-nowel": {
      "title": "Monstres de la Taïga de Nowel",
      "items": [
        {
          "name": "Abominable yiti des neiges",
          "image": "/assets/bestiaire/varietes/dofus-839.webp"
        },
        {
          "name": "Cadob'",
          "image": "/assets/bestiaire/varietes/dofus-906.webp"
        }
      ]
    },
    "famille-monstres-de-la-terre-de-nowel": {
      "title": "Monstres de la Terre de Nowel",
      "items": [
        {
          "name": "Bonhomme de neige",
          "image": "/assets/bestiaire/varietes/dofus-845.webp"
        },
        {
          "name": "Bouboule de neige",
          "image": "/assets/bestiaire/varietes/dofus-867.webp"
        },
        {
          "name": "Croc gland de Nowel",
          "image": "/assets/bestiaire/varietes/dofus-299.webp"
        },
        {
          "name": "Kanigrou hivernal",
          "image": "/assets/bestiaire/varietes/dofus-840.webp"
        },
        {
          "name": "Mininuit",
          "image": "/assets/bestiaire/varietes/dofus-891.webp"
        }
      ]
    },
    "famille-monstres-de-vulkania": {
      "title": "Monstres de Vulkania",
      "items": [
        {
          "name": "Draguisla Bonita",
          "image": "/assets/bestiaire/varietes/dofus-7175.webp"
        },
        {
          "name": "Sousouris Touriste",
          "image": "/assets/bestiaire/varietes/dofus-4819.webp"
        }
      ]
    },
    "famille-monstres-des-cavernes": {
      "title": "Monstres des cavernes",
      "items": [
        {
          "name": "Boufcoul",
          "image": "/assets/bestiaire/varietes/dofus-672.webp"
        }
      ]
    },
    "famille-monstres-des-champs-d-incarnam": {
      "title": "Monstres des champs d'Incarnam",
      "items": [
        {
          "name": "Tournesol Nébuleux",
          "image": "/assets/bestiaire/varietes/dofus-981.webp"
        }
      ]
    },
    "famille-monstres-des-plages": {
      "title": "Monstres des plages",
      "items": [
        {
          "name": "Crabe",
          "image": "/assets/bestiaire/varietes/dofus-63.webp"
        },
        {
          "name": "Étoile de la Mer d'Asse",
          "image": "/assets/bestiaire/varietes/dofus-927.webp"
        },
        {
          "name": "Moumoule",
          "image": "/assets/bestiaire/varietes/dofus-954.webp"
        },
        {
          "name": "Raul Mops",
          "image": "/assets/bestiaire/varietes/dofus-926.webp"
        },
        {"name":"Craraboss le Féérique","image":"/assets/bestiaire/varietes/dofus-63.webp"},
        {"name":"Étoilette la Bouchée","image":"/assets/bestiaire/varietes/dofus-927.webp"},
        {"name":"Moumoute la Douce","image":"/assets/bestiaire/varietes/dofus-954.webp"},
        {"name":"Rauligo le Sale","image":"/assets/bestiaire/varietes/dofus-926.webp"}
      ]
    },
    "famille-monstres-des-ruines-sous-marines": {
      "title": "Monstres des ruines sous-marines",
      "items": [
        {
          "name": "Crabe Yoloniste",
          "image": "/assets/bestiaire/varietes/dofus-4456.webp"
        },
        {
          "name": "Gambaf",
          "image": "/assets/bestiaire/varietes/dofus-4457.webp"
        },
        {
          "name": "Mantaze",
          "image": "/assets/bestiaire/varietes/dofus-4458.webp"
        },
        {
          "name": "Mol Usk",
          "image": "/assets/bestiaire/varietes/dofus-4455.webp"
        },
        {
          "name": "Tilamproie",
          "image": "/assets/bestiaire/varietes/dofus-4459.webp"
        }
      ]
    },
    "famille-monstres-des-tourbieres": {
      "title": "Monstres des Tourbières",
      "items": [
        {
          "name": "Bourbassingue",
          "image": "/assets/bestiaire/varietes/dofus-1059.webp"
        },
        {
          "name": "Le Ouassingue Entourbé",
          "image": "/assets/bestiaire/varietes/dofus-495.webp"
        },
        {
          "name": "Roissingue",
          "image": "/assets/bestiaire/varietes/dofus-1057.webp"
        },
        {
          "name": "Tourbassingue",
          "image": "/assets/bestiaire/varietes/dofus-1058.webp"
        },
        {"name":"Bouliver le Géant","image":"/assets/bestiaire/varietes/dofus-1059.webp"},
        {"name":"Ouashouash l'Exubérant","image":"/assets/bestiaire/varietes/dofus-495.webp"},
        {"name":"Roy le Merlin","image":"/assets/bestiaire/varietes/dofus-1057.webp"},
        {"name":"Tourbiket le Virevoletant","image":"/assets/bestiaire/varietes/dofus-1058.webp"}
      ]
    },

    "famille-monstres-du-havre-de-nowel": {
      "title": "Monstres du Havre de Nowel",
      "items": [
        {
          "name": "Kipik",
          "image": "/assets/bestiaire/varietes/dofus-849.webp"
        },
        {
          "name": "Kitsou nakwatus",
          "image": "/assets/bestiaire/varietes/dofus-896.webp"
        },
        {
          "name": "Kwakus",
          "image": "/assets/bestiaire/varietes/dofus-901.webp"
        }
      ]
    },
    "famille-monstres-du-repos": {
      "title": "Monstres du repos",
      "items": [
        {
          "name": "Garglyphe",
          "image": "/assets/bestiaire/varietes/dofus-5227.webp"
        },
        {
          "name": "Gargrouille",
          "image": "/assets/bestiaire/varietes/dofus-498.webp"
        },
        {
          "name": "La Ouassingue",
          "image": "/assets/bestiaire/varietes/dofus-495.webp"
        },
        {
          "name": "Le Ouassingue",
          "image": "/assets/bestiaire/varietes/dofus-496.webp"
        },
        {"name":"Garsim le Mort","image":"/assets/bestiaire/varietes/dofus-498.webp"},
        {"name":"Ouassébo l'Esthète","image":"/assets/bestiaire/varietes/dofus-496.webp"},
        {"name":"Ouature la Mobile","image":"/assets/bestiaire/varietes/dofus-495.webp"}
      ]
    },
    "famille-muldos-sauvages": {
      "title": "Muldos sauvages",
      "items": [
        {
          "name": "Muldo doré sauvage",
          "image": "/assets/bestiaire/varietes/dofus-4438.webp"
        },
        {
          "name": "Muldo ébène sauvage",
          "image": "/assets/bestiaire/varietes/dofus-4435.webp"
        },
        {
          "name": "Muldo indigo sauvage",
          "image": "/assets/bestiaire/compagnons/muldo.webp"
        },
        {
          "name": "Muldo orchidée sauvage",
          "image": "/assets/bestiaire/varietes/dofus-4436.webp"
        },
        {
          "name": "Muldo pourpre sauvage",
          "image": "/assets/bestiaire/varietes/dofus-4437.webp"
        }
      ]
    },
    "famille-obscuranti": {
      "title": "Obscuranti",
      "items": [
        {
          "name": "Brutopak",
          "image": "/assets/bestiaire/varietes/dofus-3568.webp"
        },
        {
          "name": "Caznoar",
          "image": "/assets/bestiaire/varietes/dofus-3569.webp"
        },
        {
          "name": "Noctulule",
          "image": "/assets/bestiaire/varietes/dofus-3566.webp"
        },
        {
          "name": "Panterreur",
          "image": "/assets/bestiaire/varietes/dofus-3567.webp"
        },
        {
          "name": "Sombléro",
          "image": "/assets/bestiaire/varietes/dofus-3570.webp"
        }
      ]
    },
    "famille-palmikos": {
      "title": "Palmikos",
      "items": [
        {
          "name": "Grokoko",
          "image": "/assets/bestiaire/varietes/dofus-4152.webp"
        },
        {
          "name": "Kokoko",
          "image": "/assets/bestiaire/varietes/dofus-209.webp"
        },
        {
          "name": "Nodkoko",
          "image": "/assets/bestiaire/varietes/dofus-218.webp"
        },
        {
          "name": "Tikoko",
          "image": "/assets/bestiaire/varietes/dofus-208.webp"
        },
        {"name":"Koktèle le Secoué","image":"/assets/bestiaire/varietes/dofus-209.webp"},
        {"name":"Nodkoku le Trahi","image":"/assets/bestiaire/varietes/dofus-218.webp"},
        {"name":"Tikosto le Mousse","image":"/assets/bestiaire/varietes/dofus-208.webp"}
      ]
    },
    "famille-peuple-de-l-arbre": {
      "title": "Peuple de l'Arbre",
      "items": [
        {
          "name": "Abrakleur Clair",
          "image": "/assets/bestiaire/varietes/dofus-1047.webp"
        },
        {
          "name": "Kaskargo",
          "image": "/assets/bestiaire/varietes/dofus-1044.webp"
        },
        {
          "name": "Meupette",
          "image": "/assets/bestiaire/varietes/dofus-1046.webp"
        },
        {
          "name": "Poolay",
          "image": "/assets/bestiaire/varietes/dofus-1043.webp"
        },
        {"name":"Abrinos le Clair","image":"/assets/bestiaire/varietes/dofus-1047.webp"},
        {"name":"Kaskapointhe la Couverte","image":"/assets/bestiaire/varietes/dofus-1044.webp"},
        {"name":"Meuroup le Prêtre","image":"/assets/bestiaire/varietes/dofus-1046.webp"},
        {"name":"Poolopo la Traditionnelle","image":"/assets/bestiaire/varietes/dofus-1043.webp"},
        {"name":"Toutouf le Velu","image":"/assets/bestiaire/varietes/dofus-2382.webp"}
      ]
    },
    "famille-phorreurs": {
      "title": "Phorreurs",
      "items": [
        {
          "name": "Mère Veilleuse",
          "image": "/assets/bestiaire/varietes/dofus-3662.webp"
        },
        {
          "name": "Métaphorreur",
          "image": "/assets/bestiaire/varietes/dofus-3659.webp"
        },
        {
          "name": "Père Phorreur",
          "image": "/assets/bestiaire/varietes/dofus-3660.webp"
        },
        {
          "name": "Phorrêveur",
          "image": "/assets/bestiaire/varietes/dofus-3658.webp"
        },
        {
          "name": "Phozami",
          "image": "/assets/bestiaire/varietes/dofus-3661.webp"
        }
      ]
    },
    "famille-pirates-de-l-arche-d-otomai": {
      "title": "Pirates de l'Arche d'Otomaï",
      "items": [
        {
          "name": "Barbroussa",
          "image": "/assets/bestiaire/varietes/dofus-1049.webp"
        },
        {
          "name": "Le Flib",
          "image": "/assets/bestiaire/varietes/dofus-1050.webp"
        },
        {
          "name": "Sparo",
          "image": "/assets/bestiaire/varietes/dofus-1048.webp"
        },
        {"name":"Barebourd le Comte","image":"/assets/bestiaire/varietes/dofus-1049.webp"},
        {"name":"Sparoket le Lanceur","image":"/assets/bestiaire/varietes/dofus-1048.webp"}
      ]
    },
    "famille-pirates-de-moon": {
      "title": "Pirates de Moon",
      "items": [
        {
          "name": "Boomba",
          "image": "/assets/bestiaire/varietes/dofus-1229.webp"
        },
        {
          "name": "Canondorf",
          "image": "/assets/bestiaire/varietes/dofus-1230.webp"
        },
        {
          "name": "Ivremor",
          "image": "/assets/bestiaire/varietes/dofus-4161.webp"
        },
        {
          "name": "Nakunbra",
          "image": "/assets/bestiaire/varietes/dofus-1231.webp"
        },
        {
          "name": "Ricanif",
          "image": "/assets/bestiaire/varietes/dofus-4160.webp"
        },
        {"name":"Boombata le Garde","image":"/assets/bestiaire/varietes/dofus-1229.webp"},
        {"name":"Caboume l'Artilleur","image":"/assets/bestiaire/varietes/dofus-1230.webp"},
        {"name":"Nakuneuye le Borgne","image":"/assets/bestiaire/varietes/dofus-1231.webp"}
      ]
    },
    "famille-pirates-naufrages": {
      "title": "Pirates naufragés",
      "items": [
        {
          "name": "Boomba saoulé",
          "image": "/assets/bestiaire/varietes/dofus-1229.webp"
        },
        {
          "name": "Canondorf débutant",
          "image": "/assets/bestiaire/varietes/dofus-1230.webp"
        },
        {
          "name": "Coffre Maudit du Flib",
          "image": "/assets/bestiaire/boss/dofus-252.webp"
        },
        {
          "name": "Nakunbra esseulé",
          "image": "/assets/bestiaire/varietes/dofus-1231.webp"
        }
      ]
    },
    "famille-plantalas": {
      "title": "Plantalas",
      "items": [
        {
          "name": "Bambouto",
          "image": "/assets/bestiaire/varietes/dofus-6318.webp"
        },
        {
          "name": "Bulbiflore",
          "image": "/assets/bestiaire/varietes/dofus-6322.webp"
        },
        {
          "name": "Bulbuisson",
          "image": "/assets/bestiaire/varietes/dofus-6321.webp"
        },
        {
          "name": "Floristile",
          "image": "/assets/bestiaire/varietes/dofus-6320.webp"
        },
        {
          "name": "Grenufar",
          "image": "/assets/bestiaire/varietes/dofus-6323.webp"
        },
        {"name":"Bambouské le Camouflé","image":"/assets/bestiaire/varietes/dofus-6318.webp"},
        {"name":"Bulsavon le Gonflé","image":"/assets/bestiaire/varietes/dofus-6321.webp"},
        {"name":"Floriste la Cannibale","image":"/assets/bestiaire/varietes/dofus-6320.webp"},
        {"name":"Grenuche la Gentille","image":"/assets/bestiaire/varietes/dofus-6323.webp"}
      ]
    },
    "famille-plantes-des-champs": {
      "title": "Plantes des champs",
      "items": [
        {
          "name": "Épouvanteur",
          "image": "/assets/bestiaire/varietes/dofus-4820.webp"
        },
        {
          "name": "Gardienne Champêtre",
          "image": "/assets/bestiaire/varietes/dofus-4821.webp"
        },
        {
          "name": "Tournesol Sauvage",
          "image": "/assets/bestiaire/varietes/dofus-48.webp"
        },
        {"name":"Pissdane l'Insipide","image":"/assets/bestiaire/varietes/dofus-2348.webp"},
        {"name":"Rostensyl la Cuisinière","image":"/assets/bestiaire/varietes/dofus-2277.webp"},
        {"name":"Roz la Magicienne","image":"/assets/bestiaire/varietes/dofus-2352.webp"},
        {"name":"Tour le Vice","image":"/assets/bestiaire/varietes/dofus-48.webp"}
      ]
    },
    "famille-possedes": {
      "title": "Possédés",
      "items": [
        {
          "name": "Belilith",
          "image": "/assets/bestiaire/varietes/dofus-6651.webp"
        },
        {
          "name": "Bwariok",
          "image": "/assets/bestiaire/varietes/dofus-6652.webp"
        },
        {
          "name": "Eninferno",
          "image": "/assets/bestiaire/varietes/dofus-6656.webp"
        },
        {
          "name": "Krâradia",
          "image": "/assets/bestiaire/varietes/dofus-6650.webp"
        },
        {
          "name": "Porkzebuth",
          "image": "/assets/bestiaire/varietes/dofus-6653.webp"
        }
      ]
    },
    "famille-protecteurs-d-ephedrya": {
      "title": "Protecteurs d'Ephedrya",
      "items": [
        {
          "name": "Armuguet",
          "image": "/assets/bestiaire/varietes/dofus-7207.webp"
        },
        {
          "name": "Caméliache",
          "image": "/assets/bestiaire/varietes/dofus-7206.webp"
        },
        {
          "name": "Coquelicogne",
          "image": "/assets/bestiaire/varietes/dofus-7208.webp"
        },
        {
          "name": "Soldalia",
          "image": "/assets/bestiaire/varietes/dofus-7205.webp"
        },
        {
          "name": "Statulipe",
          "image": "/assets/bestiaire/varietes/dofus-7209.webp"
        }
      ]
    },
    "famille-protecteurs-du-sanctuaire-des-jardins-eternels": {
      "title": "Protecteurs du Sanctuaire des Jardins éternels",
      "items": [
        {
          "name": "Dahliane",
          "image": "/assets/bestiaire/varietes/dofus-8288.webp"
        },
        {
          "name": "Fracamélia",
          "image": "/assets/bestiaire/varietes/dofus-8286.webp"
        },
        {
          "name": "Muguégide",
          "image": "/assets/bestiaire/varietes/dofus-8287.webp"
        },
        {
          "name": "Tritulipe",
          "image": "/assets/bestiaire/varietes/dofus-8285.webp"
        }
      ]
    },
    "famille-rats-bontariens": {
      "title": "Rats Bontariens",
      "items": [
        {
          "name": "Aloevée Rate",
          "image": "/assets/bestiaire/varietes/dofus-6744.webp"
        },
        {
          "name": "Capoei Rat",
          "image": "/assets/bestiaire/varietes/dofus-942.webp"
        },
        {
          "name": "Chak Rat",
          "image": "/assets/bestiaire/varietes/dofus-941.webp"
        },
        {
          "name": "Chika Rat",
          "image": "/assets/bestiaire/varietes/dofus-6743.webp"
        },
        {
          "name": "Scélée Rate",
          "image": "/assets/bestiaire/varietes/dofus-938.webp"
        }
      ]
    },
    "famille-rats-brakmariens": {
      "title": "Rats Brâkmariens",
      "items": [
        {
          "name": "Rat Li",
          "image": "/assets/bestiaire/varietes/dofus-936.webp"
        },
        {
          "name": "Rat Plapla",
          "image": "/assets/bestiaire/varietes/dofus-935.webp"
        },
        {
          "name": "Rat Sio",
          "image": "/assets/bestiaire/varietes/dofus-937.webp"
        },
        {
          "name": "Rate Atinée",
          "image": "/assets/bestiaire/varietes/dofus-6739.webp"
        },
        {
          "name": "Rate Iboisée",
          "image": "/assets/bestiaire/varietes/dofus-6742.webp"
        }
      ]
    },
    "famille-rats-makneens": {
      "title": "Rats Maknéens",
      "items": [
        {
          "name": "Guerrier Mental",
          "image": "/assets/bestiaire/varietes/dofus-4825.webp"
        },
        {
          "name": "Ramane d'Égoutant",
          "image": "/assets/bestiaire/varietes/dofus-3205.webp"
        },
        {
          "name": "Rat d'Égoutant",
          "image": "/assets/bestiaire/varietes/dofus-475.webp"
        },
        {
          "name": "Rat d'Hyoactif",
          "image": "/assets/bestiaire/varietes/dofus-449.webp"
        },
        {"name":"Ramitant le Dilettante","image":"/assets/bestiaire/varietes/dofus-3205.webp"},
        {"name":"Ratéhaifaim le Professeur","image":"/assets/bestiaire/varietes/dofus-449.webp"},
        {"name":"Ratlbol l'Aigri","image":"/assets/bestiaire/varietes/dofus-475.webp"}
      ]
    },
    "famille-rats-strubiens": {
      "title": "Rats Strubiens",
      "items": [
        {
          "name": "Milirat Strubien",
          "image": "/assets/bestiaire/varietes/dofus-475.webp"
        },
        {
          "name": "Ramane Strubien",
          "image": "/assets/bestiaire/varietes/dofus-3205.webp"
        },
        {
          "name": "Scélérat Strubien",
          "image": "/assets/bestiaire/varietes/dofus-465.webp"
        },
        {"name":"Milipussien le Géant","image":"/assets/bestiaire/varietes/dofus-475.webp"},
        {"name":"Radoutable le Craint","image":"/assets/bestiaire/varietes/dofus-465.webp"}
      ]
    },
    "famille-ravageurs": {
      "title": "Ravageurs",
      "items": [
        {
          "name": "Brutasmodan",
          "image": "/assets/bestiaire/varietes/dofus-6787.webp"
        },
        {
          "name": "Démoloch",
          "image": "/assets/bestiaire/varietes/dofus-6790.webp"
        },
        {
          "name": "Diabélial",
          "image": "/assets/bestiaire/varietes/dofus-6788.webp"
        },
        {
          "name": "Maléphisto",
          "image": "/assets/bestiaire/varietes/dofus-6791.webp"
        },
        {
          "name": "Typhomet",
          "image": "/assets/bestiaire/varietes/dofus-6789.webp"
        }
      ]
    },
    "famille-rebelles-de-la-futaie": {
      "title": "Rebelles de la futaie",
      "items": [
        {
          "name": "Buffalourd",
          "image": "/assets/bestiaire/varietes/dofus-7194.webp"
        },
        {
          "name": "Grolours",
          "image": "/assets/bestiaire/varietes/dofus-7195.webp"
        },
        {
          "name": "Thomondor",
          "image": "/assets/bestiaire/varietes/dofus-7193.webp"
        },
        {
          "name": "Timongouste",
          "image": "/assets/bestiaire/varietes/dofus-7192.webp"
        },
        {
          "name": "Trankilou",
          "image": "/assets/bestiaire/varietes/dofus-7196.webp"
        }
      ]
    },
    "famille-rhoarims": {
      "title": "Rhoarims",
      "items": [
        {
          "name": "Domptueuse",
          "image": "/assets/bestiaire/varietes/dofus-8039.webp"
        },
        {
          "name": "Ébourifauve",
          "image": "/assets/bestiaire/varietes/dofus-8038.webp"
        },
        {
          "name": "Voracle",
          "image": "/assets/bestiaire/varietes/dofus-8040.webp"
        }
      ]
    },
    "famille-ruffians-de-cania": {
      "title": "Ruffians de Cania",
      "items": [
        {
          "name": "Foufayteur",
          "image": "/assets/bestiaire/varietes/dofus-4574.webp"
        },
        {
          "name": "Kanigrou",
          "image": "/assets/bestiaire/varietes/dofus-287.webp"
        },
        {
          "name": "Maître Bolet",
          "image": "/assets/bestiaire/varietes/dofus-371.webp"
        },
        {
          "name": "Vétauran",
          "image": "/assets/bestiaire/varietes/dofus-4575.webp"
        },
        {"name":"Fouflay le Retombé","image":"/assets/bestiaire/varietes/dofus-4574.webp"},
        {"name":"Kanasukr le Mielleux","image":"/assets/bestiaire/varietes/dofus-287.webp"},
        {"name":"Maître Champeur le Sabreur","image":"/assets/bestiaire/varietes/dofus-371.webp"},
        {"name":"Vétaurine l'Énergisé","image":"/assets/bestiaire/varietes/dofus-4575.webp"}
      ]
    },
    "famille-sanguinaires": {
      "title": "Sanguinaires",
      "items": [
        {
          "name": "Fléaunide",
          "image": "/assets/bestiaire/varietes/dofus-6022.webp"
        },
        {
          "name": "Macabrateur",
          "image": "/assets/bestiaire/varietes/dofus-6024.webp"
        },
        {
          "name": "Olgoth",
          "image": "/assets/bestiaire/varietes/dofus-6023.webp"
        },
        {
          "name": "Ravalame",
          "image": "/assets/bestiaire/varietes/dofus-6021.webp"
        },
        {
          "name": "Trancharnier",
          "image": "/assets/bestiaire/varietes/dofus-6025.webp"
        }
      ]
    },
    "famille-serviteurs-de-l-indicible": {
      "title": "Serviteurs de l'indicible",
      "items": [
        {
          "name": "Grofond",
          "image": "/assets/bestiaire/varietes/dofus-4448.webp"
        },
        {
          "name": "Klûtiste",
          "image": "/assets/bestiaire/varietes/dofus-4452.webp"
        },
        {
          "name": "Li-Fo",
          "image": "/assets/bestiaire/varietes/dofus-4451.webp"
        },
        {
          "name": "N'yalg",
          "image": "/assets/bestiaire/varietes/dofus-4449.webp"
        },
        {
          "name": "Shokkoth",
          "image": "/assets/bestiaire/varietes/dofus-4450.webp"
        }
      ]
    },
    "famille-sidimonstres": {
      "title": "Sidimonstres",
      "items": [
        {
          "name": "Croc Gland",
          "image": "/assets/bestiaire/varietes/dofus-299.webp"
        },
        {
          "name": "Crowneille",
          "image": "/assets/bestiaire/varietes/dofus-3096.webp"
        },
        {
          "name": "Kolérat",
          "image": "/assets/bestiaire/varietes/dofus-4819.webp"
        },
        {
          "name": "Macien",
          "image": "/assets/bestiaire/varietes/dofus-301.webp"
        },
        {"name":"Crognan le Barbare","image":"/assets/bestiaire/varietes/dofus-3096.webp"},
        {"name":"Cromikay le Néophyte","image":"/assets/bestiaire/varietes/dofus-299.webp"},
        {"name":"Kolforthe l'Indécollable","image":"/assets/bestiaire/varietes/dofus-4819.webp"},
        {"name":"Scorpitène l'Enflammé","image":"/assets/bestiaire/varietes/dofus-2285.webp"}
      ]
    },
    "famille-submerges": {
      "title": "Submergés",
      "items": [
        {
          "name": "Crânonier",
          "image": "/assets/bestiaire/varietes/dofus-5114.webp"
        },
        {
          "name": "Funespadon",
          "image": "/assets/bestiaire/varietes/dofus-5113.webp"
        },
        {
          "name": "Macrab",
          "image": "/assets/bestiaire/varietes/dofus-5115.webp"
        },
        {
          "name": "Tournoyé",
          "image": "/assets/bestiaire/varietes/dofus-5112.webp"
        },
        {
          "name": "Zombruth",
          "image": "/assets/bestiaire/varietes/dofus-5111.webp"
        }
      ]
    },
    "famille-sulfurieux": {
      "title": "Sulfurieux",
      "items": [
        {
          "name": "Atomystique",
          "image": "/assets/bestiaire/varietes/dofus-2866.webp"
        },
        {
          "name": "Crapeur",
          "image": "/assets/bestiaire/varietes/dofus-2865.webp"
        },
        {
          "name": "Fumrirolle",
          "image": "/assets/bestiaire/varietes/dofus-2868.webp"
        },
        {
          "name": "Mofette",
          "image": "/assets/bestiaire/varietes/dofus-2867.webp"
        },
        {
          "name": "Solfataré",
          "image": "/assets/bestiaire/varietes/dofus-2869.webp"
        }
      ]
    },
    "famille-sylvesprits": {
      "title": "Sylvesprits",
      "items": [
        {
          "name": "Abrazif",
          "image": "/assets/bestiaire/varietes/dofus-2898.webp"
        },
        {
          "name": "Dramanite",
          "image": "/assets/bestiaire/varietes/dofus-2895.webp"
        },
        {
          "name": "Fistulor",
          "image": "/assets/bestiaire/varietes/dofus-2896.webp"
        },
        {
          "name": "Fongeur",
          "image": "/assets/bestiaire/varietes/dofus-2897.webp"
        },
        {
          "name": "Mérulette",
          "image": "/assets/bestiaire/varietes/dofus-2900.webp"
        }
      ]
    },
    "famille-tanuki": {
      "title": "Tanuki",
      "items": [
        {
          "name": "Ishigro Pake",
          "image": "/assets/bestiaire/varietes/dofus-6220.webp"
        },
        {
          "name": "Lolojiki",
          "image": "/assets/bestiaire/varietes/dofus-6223.webp"
        },
        {
          "name": "Parashukouï",
          "image": "/assets/bestiaire/varietes/dofus-6222.webp"
        },
        {
          "name": "Shinibaru",
          "image": "/assets/bestiaire/varietes/dofus-6219.webp"
        },
        {
          "name": "Tétonuki",
          "image": "/assets/bestiaire/varietes/dofus-6221.webp"
        },
        {"name":"Bonpake le Chavireur","image":"/assets/bestiaire/varietes/dofus-6220.webp"},
        {"name":"Parapadkouï l'Émasculé","image":"/assets/bestiaire/varietes/dofus-6222.webp"},
        {"name":"Tétonée la Plantureuse","image":"/assets/bestiaire/varietes/dofus-6221.webp"},
        {"name":"Tilolo la Bien Moulée","image":"/assets/bestiaire/varietes/dofus-6223.webp"}
      ]
    },
    "famille-tortues-de-moon": {
      "title": "Tortues de Moon",
      "items": [
        {
          "name": "Tortue Bleue",
          "image": "/assets/bestiaire/varietes/dofus-221.webp"
        },
        {
          "name": "Tortue Jaune",
          "image": "/assets/bestiaire/varietes/dofus-223.webp"
        },
        {
          "name": "Tortue Rouge",
          "image": "/assets/bestiaire/varietes/dofus-220.webp"
        },
        {
          "name": "Tortue Verte",
          "image": "/assets/bestiaire/varietes/dofus-222.webp"
        },
        {"name":"Tortenssia la Fleurie","image":"/assets/bestiaire/varietes/dofus-221.webp"},
        {"name":"Torthur la Lutte","image":"/assets/bestiaire/varietes/dofus-223.webp"},
        {"name":"Tortilleur le Coulé","image":"/assets/bestiaire/varietes/dofus-222.webp"},
        {"name":"Tortorak le Cornu","image":"/assets/bestiaire/varietes/dofus-220.webp"}
      ]
    },
    "famille-trithons": {
      "title": "Trithons",
      "items": [
        {
          "name": "Diondin",
          "image": "/assets/bestiaire/varietes/dofus-4443.webp"
        },
        {
          "name": "Poulpée",
          "image": "/assets/bestiaire/varietes/dofus-4440.webp"
        },
        {
          "name": "Rilur",
          "image": "/assets/bestiaire/varietes/dofus-4442.webp"
        },
        {
          "name": "Tourthon",
          "image": "/assets/bestiaire/varietes/dofus-4439.webp"
        },
        {
          "name": "Tryde",
          "image": "/assets/bestiaire/varietes/dofus-4441.webp"
        }
      ]
    },
    "famille-vermines-des-champs": {
      "title": "Vermines des champs",
      "items": [
        {
          "name": "Campagnoll",
          "image": "/assets/bestiaire/varietes/dofus-4819.webp"
        },
        {
          "name": "Champ Champ",
          "image": "/assets/bestiaire/varietes/dofus-59.webp"
        },
        {"name":"Arakule la Revancharde","image":"/assets/bestiaire/varietes/dofus-2310.webp"},
        {"name":"Chamchie le Difficile","image":"/assets/bestiaire/varietes/dofus-59.webp"},
        {"name":"Mosketère le Dévoué","image":"/assets/bestiaire/varietes/dofus-2336.webp"}
      ]
    },
    "famille-vers-des-sables": {
      "title": "Vers des sables",
      "items": [
        {
          "name": "Cycloporth",
          "image": "/assets/bestiaire/varietes/dofus-4731.webp"
        },
        {
          "name": "Masticroc",
          "image": "/assets/bestiaire/varietes/dofus-4729.webp"
        },
        {
          "name": "Morsquale",
          "image": "/assets/bestiaire/varietes/dofus-4730.webp"
        },
        {
          "name": "Pikténia",
          "image": "/assets/bestiaire/varietes/dofus-4727.webp"
        },
        {
          "name": "Trémorse",
          "image": "/assets/bestiaire/varietes/dofus-4728.webp"
        }
      ]
    },
    "famille-vilinsekts": {
      "title": "Vilinsekts",
      "items": [
        {
          "name": "Cafarcher",
          "image": "/assets/bestiaire/varietes/dofus-3940.webp"
        },
        {
          "name": "Céglumen",
          "image": "/assets/bestiaire/varietes/dofus-3944.webp"
        },
        {
          "name": "Mirgrillon",
          "image": "/assets/bestiaire/varietes/dofus-3942.webp"
        },
        {
          "name": "Pyrasite",
          "image": "/assets/bestiaire/varietes/dofus-3941.webp"
        },
        {
          "name": "Sakarien",
          "image": "/assets/bestiaire/varietes/dofus-3943.webp"
        }
      ]
    },
    "famille-volkornes-sauvages": {
      "title": "Volkornes sauvages",
      "items": [
        {
          "name": "Volkorne ébène sauvage",
          "image": "/assets/bestiaire/varietes/dofus-5311.webp"
        },
        {
          "name": "Volkorne indigo sauvage",
          "image": "/assets/bestiaire/compagnons/volkorne.webp"
        },
        {
          "name": "Volkorne orchidée sauvage",
          "image": "/assets/bestiaire/varietes/dofus-5308.webp"
        },
        {
          "name": "Volkorne pourpre sauvage",
          "image": "/assets/bestiaire/varietes/dofus-5313.webp"
        }
      ]
    },
    "famille-waddicts": {
      "title": "Waddicts",
      "items": [
        {
          "name": "Twakeuf",
          "image": "/assets/bestiaire/varietes/dofus-5652.webp"
        },
        {
          "name": "Waccro",
          "image": "/assets/bestiaire/varietes/dofus-5690.webp"
        },
        {
          "name": "Wadnozéam",
          "image": "/assets/bestiaire/varietes/dofus-5689.webp"
        },
        {
          "name": "Wadulant",
          "image": "/assets/bestiaire/varietes/dofus-5692.webp"
        },
        {
          "name": "Warkaïk",
          "image": "/assets/bestiaire/varietes/dofus-5691.webp"
        }
      ]
    },
    "famille-xelomorphes": {
      "title": "Xélomorphes",
      "items": [
        {
          "name": "Brikablak",
          "image": "/assets/bestiaire/varietes/dofus-3856.webp"
        },
        {
          "name": "Éklatleth",
          "image": "/assets/bestiaire/varietes/dofus-3857.webp"
        },
        {
          "name": "Farfacette",
          "image": "/assets/bestiaire/varietes/dofus-3855.webp"
        },
        {
          "name": "Gromorso",
          "image": "/assets/bestiaire/varietes/dofus-3854.webp"
        },
        {
          "name": "Segmantid",
          "image": "/assets/bestiaire/varietes/dofus-3858.webp"
        }
      ]
    },
    "famille-yokai-des-tombeaux": {
      "title": "Yokai des Tombeaux",
      "items": [
        {
          "name": "Bakazako",
          "image": "/assets/bestiaire/varietes/dofus-6390.webp"
        },
        {
          "name": "Kaonashi",
          "image": "/assets/bestiaire/varietes/dofus-6391.webp"
        },
        {
          "name": "Madura",
          "image": "/assets/bestiaire/varietes/dofus-6389.webp"
        },
        {
          "name": "Onigori",
          "image": "/assets/bestiaire/varietes/dofus-6393.webp"
        },
        {
          "name": "Tsume-bozu",
          "image": "/assets/bestiaire/varietes/dofus-6392.webp"
        },
        {"name":"Bakaglace le Congelé","image":"/assets/bestiaire/varietes/dofus-6390.webp"},
        {"name":"Kaonucléair l'Instable","image":"/assets/bestiaire/varietes/dofus-6391.webp"},
        {"name":"Madgang le Docteur","image":"/assets/bestiaire/varietes/dofus-6389.webp"},
        {"name":"Tsumani l'Inondeur","image":"/assets/bestiaire/varietes/dofus-6392.webp"}
      ]
    },
    "famille-yokianzhi-d-encre": {
      "title": "Yokianzhi d'Encre",
      "items": [
        {
          "name": "Fugokam",
          "image": "/assets/bestiaire/varietes/dofus-6477.webp"
        },
        {
          "name": "Mabram",
          "image": "/assets/bestiaire/varietes/dofus-6475.webp"
        },
        {
          "name": "Rokoram",
          "image": "/assets/bestiaire/varietes/dofus-6474.webp"
        },
        {
          "name": "Shinlam",
          "image": "/assets/bestiaire/varietes/dofus-6473.webp"
        },
        {
          "name": "Tsunam",
          "image": "/assets/bestiaire/varietes/dofus-6476.webp"
        }
      ]
    },
    "famille-yokianzhi-de-papier": {
      "title": "Yokianzhi de Papier",
      "items": [
        {
          "name": "Imafugo",
          "image": "/assets/bestiaire/varietes/dofus-6471.webp"
        },
        {
          "name": "Imetsu",
          "image": "/assets/bestiaire/varietes/dofus-6470.webp"
        },
        {
          "name": "Imiyama",
          "image": "/assets/bestiaire/varietes/dofus-6469.webp"
        },
        {
          "name": "Imorok",
          "image": "/assets/bestiaire/varietes/dofus-6468.webp"
        },
        {
          "name": "Imushin",
          "image": "/assets/bestiaire/varietes/dofus-6467.webp"
        }
      ]
    },
    "famille-zarbivores": {
      "title": "Zarbivores",
      "items": [
        {
          "name": "Amphibouc",
          "image": "/assets/bestiaire/varietes/dofus-8046.webp"
        },
        {
          "name": "Brutapir",
          "image": "/assets/bestiaire/varietes/dofus-8044.webp"
        },
        {
          "name": "Gropotam",
          "image": "/assets/bestiaire/varietes/dofus-8045.webp"
        },
        {
          "name": "Gyrafor",
          "image": "/assets/bestiaire/varietes/dofus-8042.webp"
        },
        {
          "name": "Lapilope",
          "image": "/assets/bestiaire/varietes/dofus-8043.webp"
        }
      ]
    },
    "famille-zoths": {
      "title": "Zoths",
      "items": [
        {
          "name": "Disciple Zoth",
          "image": "/assets/bestiaire/varietes/dofus-1055.webp"
        },
        {
          "name": "Gamine Zoth",
          "image": "/assets/bestiaire/varietes/dofus-1053.webp"
        },
        {
          "name": "Guerrier Zoth",
          "image": "/assets/bestiaire/varietes/dofus-1054.webp"
        },
        {
          "name": "Maître Zoth",
          "image": "/assets/bestiaire/varietes/dofus-1052.webp"
        },
        {
          "name": "Sergent Zoth",
          "image": "/assets/bestiaire/varietes/dofus-1056.webp"
        },
        {"name":"Diskord le Belliqueux","image":"/assets/bestiaire/varietes/dofus-1055.webp"},
        {"name":"Don Kizoth l'Obstiné","image":"/assets/bestiaire/varietes/dofus-1052.webp"},
        {"name":"Gastroth la Contagieuse","image":"/assets/bestiaire/varietes/dofus-1053.webp"},
        {"name":"Guerumoth le Collant","image":"/assets/bestiaire/varietes/dofus-1054.webp"},
        {"name":"Seripoth l'Ennemi","image":"/assets/bestiaire/varietes/dofus-1056.webp"}
      ]
    },
    hominideux: {
      title: "Les Hominideux de la Tripisylve",
      items: [
        { name: "Drilldicule", image: "/assets/bestiaire/varietes/wakfu-5921.webp" },
        { name: "Gorrible", image: "/assets/bestiaire/varietes/wakfu-5919.webp" },
        { name: "Bonopabo", image: "/assets/bestiaire/varietes/wakfu-5920.webp" },
        { name: "Tamarin Dodouss", image: "/assets/bestiaire/varietes/wakfu-5923.webp" },
        { name: "Houtant l'orangé", image: "/assets/bestiaire/varietes/wakfu-5924.webp" }
      ]
    },
    "verts-de-vase": {
      title: "Les Verts de vase de la Tourbière hanchantée",
      items: [
        { name: "Abrâle d'eau", image: "/assets/bestiaire/varietes/wakfu-5925.webp" },
        { name: "Gelotus", image: "/assets/bestiaire/varietes/wakfu-5927.webp" },
        { name: "Kappalgue", image: "/assets/bestiaire/varietes/wakfu-5934.webp" },
        { name: "Saulitaire", image: "/assets/bestiaire/varietes/wakfu-5926.webp" },
        { name: "D'eau râle exploratrice", image: "/assets/bestiaire/varietes/wakfu-5929.webp" },
        { name: "Involucre", image: "/assets/bestiaire/varietes/wakfu-5930.webp" }
      ]
    },
    charbosaures: {
      title: "Les Charbosaures des Écailles Pourpres",
      items: [
        { name: "Ignécaille", image: "/assets/bestiaire/varietes/ignecaille.webp" },
        { name: "Flammècheur", image: "/assets/bestiaire/varietes/flammecheur.webp" },
        { name: "Lézardent", image: "/assets/bestiaire/varietes/lezardent.webp" },
        { name: "Volcroqueur", image: "/assets/bestiaire/varietes/volcroqueur.webp" }
      ]
    },
    zephyvernes: {
      title: "Les Zéphyvernes du Mont Émeraude",
      items: [
        { name: "Lézarélé", image: "/assets/bestiaire/varietes/lezarele.webp" },
        { name: "Dodonte", image: "/assets/bestiaire/varietes/dodonte.webp" },
        { name: "Tornagon", image: "/assets/bestiaire/varietes/tornagon.webp" },
        { name: "Plumosaure", image: "/assets/bestiaire/varietes/plumosaure.webp" }
      ]
    },
    mandragons: {
      title: "Les Mandragons du Jardin Ocre",
      items: [
        { name: "Troncaille", image: "/assets/bestiaire/varietes/troncaille.webp" },
        { name: "Dracinaire", image: "/assets/bestiaire/varietes/dracinaire.webp" },
        { name: "Coniféroce", image: "/assets/bestiaire/varietes/coniferoce.webp" },
        { name: "Scorbois", image: "/assets/bestiaire/varietes/scorbois.webp" }
      ]
    },
    ombrames: {
      title: "Les Ombrâmes de la Nécropole Ébène",
      items: [
        { name: "Sépulkrâne", image: "/assets/bestiaire/varietes/sepulkrane.webp" },
        { name: "Kâméléombre", image: "/assets/bestiaire/varietes/kameleombre.webp" },
        { name: "Ékocâtrix", image: "/assets/bestiaire/varietes/ekocatrix.webp" },
        { name: "Drâkéron", image: "/assets/bestiaire/varietes/drakeron.webp" }
      ]
    },
    prismantiques: {
      title: "Les Prismantiques de la Tour d'Ivoire",
      items: [
        { name: "Nacréléon", image: "/assets/bestiaire/varietes/nacreleon.webp" },
        { name: "Albâtrix", image: "/assets/bestiaire/varietes/albatrix.webp" },
        { name: "Tortivoire", image: "/assets/bestiaire/varietes/tortivoire.webp" },
        { name: "Marbragon", image: "/assets/bestiaire/varietes/marbragon.webp" }
      ]
    },
    thalassydres: {
      title: "Les Thalassydres des Profondeurs Turquoise",
      items: [
        { name: "Murhaine", image: "/assets/bestiaire/varietes/murhaine.webp" },
        { name: "Scorpioche", image: "/assets/bestiaire/varietes/scorpioche.webp" },
        { name: "Reptikal", image: "/assets/bestiaire/varietes/reptikal.webp" },
        { name: "Dralamet", image: "/assets/bestiaire/varietes/dralamet.webp" }
      ]
    },
    abyssaux: {
      title: "Les Abyssaux du Gouffre du Gigalodon",
      items: [
        { name: "Madrépire", image: "/assets/bestiaire/varietes/madrepire.webp" },
        { name: "Kokayou", image: "/assets/bestiaire/varietes/kokayou.webp" },
        { name: "Léviatank", image: "/assets/bestiaire/varietes/leviatank.webp" },
        { name: "Calarmure", image: "/assets/bestiaire/varietes/calarmure.webp" },
        { name: "Écaillon", image: "/assets/bestiaire/varietes/ecaillon.webp" },
        { name: "Krak'Haine", image: "/assets/bestiaire/varietes/krak-haine.webp" }
      ]
    },
    abraknyde: {
      title: "Les Abraknydes",
      items: [
        {"name":"Araknotron Irascible","image":"/assets/bestiaire/varietes/dofus-990.webp"},
        { name: "Abrasif le décapant", image: "/assets/bestiaire/varietes/abrasif-le-decapant.webp" },
        { name: "Abribus le Protecteur", image: "/assets/bestiaire/varietes/abribus-le-protecteur.webp" },
        { name: "Abraknyde Dominant", image: "/assets/bestiaire/varietes/abraknyde-dominant.webp" },
        { name: "Abraknyde Ancestral", image: "/assets/bestiaire/varietes/abraknyde-ancestral.webp" },
        { name: "Abragland", image: "/assets/bestiaire/varietes/abragland.webp" },
        { name: "Tronknyde Sombre", image: "/assets/bestiaire/varietes/tronknyde-sombre.webp" },
        { name: "Abraknyde Sombre", image: "/assets/bestiaire/varietes/abraknyde-sombre.webp" },
        { name: "Abraknyde Sombre Dominant", image: "/assets/bestiaire/varietes/abraknyde-sombre-dominant.webp" },
        { name: "Abraknyde Vénérable", image: "/assets/bestiaire/varietes/dofus-2309.webp" },
        { name: "Abraknyde Sombre Irascible", image: "/assets/bestiaire/varietes/abraknyde-sombre-irascible.webp" },
        { name: "Tronknyde", image: "/assets/bestiaire/varietes/dofus-2299.webp" },
        { name: "Chêne Mou", image: "/assets/bestiaire/varietes/chene-mou.webp" },
        {"name":"Abrakadnuzar","image":"/assets/bestiaire/varietes/dofus-2385.webp"},
        {"name":"Abrakanette l'Encapsulé","image":"/assets/bestiaire/varietes/dofus-2388.webp"},
        {"name":"Abrakildas le Vénérable","image":"/assets/bestiaire/varietes/dofus-2309.webp"},
        {"name":"Abrakroc l'édenté","image":"/assets/bestiaire/varietes/dofus-2309.webp"},
        {"name":"Tronkoneuz la Tranchante","image":"/assets/bestiaire/varietes/dofus-2299.webp"}
      ]
    },
    arakne: {
      title: "Les Araknes",
      items: [
        { name: "Petite Arakne", image: "/assets/bestiaire/varietes/petite-arakne.webp" },
        { name: "Arakne Poilue", image: "/assets/bestiaire/varietes/arakne-poilue.webp" },
        { name: "Abrakne Kadabrakne la Magicienne", image: "/assets/bestiaire/varietes/abrakne-kadabrakne-la-magicienne.webp" },
        { name: "Arakne Dominant", image: "/assets/bestiaire/varietes/arakne-dominant.webp" },
        { name: "Arakne Majeur", image: "/assets/bestiaire/varietes/arakne-majeur.webp" },
        { name: "Arakne Majeur Dofus", image: "/assets/bestiaire/varietes/arakne-majeur-dofus.webp" },
        { name: "Araknotron", image: "/assets/bestiaire/varietes/araknotron.webp" },
        { name: "Arakne Dofus", image: "/assets/bestiaire/varietes/arakne-dofus.webp" },
        { name: "Arapex", image: "/assets/bestiaire/varietes/arapex.webp" },
        { name: "Arakmutée", image: "/assets/bestiaire/varietes/arakmutee.webp" },
        { name: "Arakne Céleste", image: "/assets/bestiaire/varietes/arakne-celeste.webp" },
        { name: "Araknelle", image: "/assets/bestiaire/varietes/araknelle.webp" },
        { name: "Arakne des Égouts", image: "/assets/bestiaire/varietes/dofus-2393.webp" },
        { name: "Araknesprit", image: "/assets/bestiaire/varietes/araknesprit.webp" },
        { name: "Arakne Gardienne", image: "/assets/bestiaire/varietes/dofus-2311.webp" },
        { name: "Arakne Alchimique", image: "/assets/bestiaire/varietes/dofus-2310.webp" },
        { name: "Arakne Minuscule", image: "/assets/bestiaire/varietes/arakne-minuscule.webp" },
        { name: "Abrakne Sombre", image: "/assets/bestiaire/varietes/dofus-2386.webp" },
        { name: "Gardienne des Égouts", image: "/assets/bestiaire/varietes/gardienne-des-egouts.webp" },
        {"name":"Abraklette le Fondant","image":"/assets/bestiaire/varietes/dofus-2386.webp"},
        {"name":"Arabord la Cruche","image":"/assets/bestiaire/varietes/dofus-2311.webp"},
        {"name":"Araknay la Galopante","image":"/assets/bestiaire/varietes/dofus-2393.webp"}
      ]
    },
    bouftou: {
      items: [
        {"name":"Boufton","image":"/assets/bestiaire/varietes/waven-484.webp"},
        {"name":"Bouflonne","image":"/assets/bestiaire/varietes/waven-42.webp"},
        {"name":"Boufpoux","image":"/assets/bestiaire/varietes/waven-393.webp"},
        {"name":"Bouftounu","image":"/assets/bestiaire/varietes/waven-60.webp"},
        {"name":"Bouflépreuse","image":"/assets/bestiaire/varietes/waven-748.webp"},
        {"name":"Bouftou de Combat","image":"/assets/bestiaire/varietes/waven-509.webp"},
        {"name":"Bouftou Nuageux","image":"/assets/bestiaire/varietes/dofus-971.webp"},
        {"name":"Boufton Pâlichon","image":"/assets/bestiaire/varietes/dofus-972.webp"},
        {"name":"Boufton Orageux","image":"/assets/bestiaire/varietes/dofus-973.webp"},
        {"name":"Bouftor Éthéré","image":"/assets/bestiaire/varietes/dofus-984.webp"},
        { name: "Boufton Blanc", image: "/assets/bestiaire/varietes/dofus-2315.webp" },
        { name: "Boufton Noir", image: "/assets/bestiaire/varietes/dofus-2316.webp" },
        { name: "Bouftou Royal", image: "/assets/bestiaire/varietes/bouftou-royal.webp" },
        { name: "Chef de Guerre Bouftou", image: "/assets/bestiaire/varietes/dofus-2324.webp" },
        { name: "Bouftou des cavernes", image: "/assets/bestiaire/varietes/bouftou-des-cavernes.webp" },
        { name: "Bouftou d'Halouine", image: "/assets/bestiaire/varietes/bouftou-d-halouine.webp" },
        { name: "Bouftou Céleste", image: "/assets/bestiaire/varietes/bouftou-celeste.webp" },
        { name: "Bouftou Noir", image: "/assets/bestiaire/varietes/bouftou-noir.webp" },
        { name: "Ballotin le Bouftou", image: "/assets/bestiaire/varietes/ballotin-le-bouftou.webp" },
        {"name":"Boudalf le Blanc","image":"/assets/bestiaire/varietes/dofus-2315.webp"},
        {"name":"Boufdégou le Refoulant","image":"/assets/bestiaire/varietes/dofus-2317.webp"},
        {"name":"Bouflet le Puéril","image":"/assets/bestiaire/varietes/dofus-2324.webp"},
        {"name":"Boulgourvil le Lointain","image":"/assets/bestiaire/varietes/dofus-2316.webp"}
      ]
    },
    tofu: {
      items: [
        {"name":"Petit Tofu","image":"/assets/bestiaire/varietes/waven-921.webp"},
        {"name":"Horde","image":"/assets/bestiaire/varietes/waven-336.webp"},
        {"name":"Tofu Tonic","image":"/assets/bestiaire/varietes/waven-281.webp"},
        {"name":"Tofu Enragé","image":"/assets/bestiaire/varietes/waven-543.webp"},
        {"name":"Tofutu","image":"/assets/bestiaire/varietes/waven-49.webp"},
        { name: "Tofu Maléfique", image: "/assets/bestiaire/varietes/dofus-2357.webp" },
        { name: "Tofu Royal", image: "/assets/bestiaire/varietes/tofu-royal.webp" },
        { name: "Tofu d'Halouine", image: "/assets/bestiaire/varietes/tofu-d-halouine.webp" },
        { name: "Tofu Noir", image: "/assets/bestiaire/varietes/tofu-noir.webp" },
        { name: "Tofu Dégénéré", image: "/assets/bestiaire/varietes/dofus-2356.webp" },
        { name: "Tofu Mutant", image: "/assets/bestiaire/varietes/tofu-mutant.webp" },
        { name: "Tofu Ventripotent", image: "/assets/bestiaire/varietes/papa-tofu-obese.webp" },
        { name: "Tofu Peintourlouré", image: "/assets/bestiaire/varietes/dofus-2355.webp" },
        { name: "Batofu", image: "/assets/bestiaire/varietes/batofu.webp" },
        { name: "Bomberfu", image: "/assets/bestiaire/varietes/bomberfu.webp" },
        { name: "Tofoune", image: "/assets/bestiaire/varietes/tofoune.webp" },
        { name: "Tofukaz", image: "/assets/bestiaire/varietes/tofukaz.webp" },
        { name: "Papa Tofu obèse", image: "/assets/bestiaire/varietes/papa-tofu-obese.webp" },
        { name: "Tofuzmo", image: "/assets/bestiaire/varietes/tofuzmo.webp" },
        { name: "Tofubine", image: "/assets/bestiaire/varietes/tofubine.webp" },
        { name: "Tofutoflamme", image: "/assets/bestiaire/varietes/tofutoflamme.webp" },
        { name: "Tofu Dodu", image: "/assets/bestiaire/varietes/tofu-dodu.webp" },
        { name: "Vilain Petit Tofu", image: "/assets/bestiaire/varietes/vilain-petit-tofu.webp" },
        {"name":"Tofuldebeu l'Explosif","image":"/assets/bestiaire/varietes/dofus-2355.webp"}
      ]
    },
    scarafeuille: {
      items: [
        { name: "Scarafeuille Rouge", image: "/assets/bestiaire/varietes/scarafeuille-rouge.webp" },
        { name: "Scarafeuille Bleu", image: "/assets/bestiaire/varietes/dofus-2281.webp" },
        { name: "Scarafeuille Vert", image: "/assets/bestiaire/varietes/dofus-2283.webp" },
        { name: "Scarafeuille Blanc", image: "/assets/bestiaire/varietes/dofus-2280.webp" },
        { name: "Scarafeuille Noir", image: "/assets/bestiaire/varietes/scarafeuille-noir.webp" },
        { name: "Scarafeuille Immature", image: "/assets/bestiaire/varietes/scarafeuille-immature.webp" },
        { name: "Scarabosse Doré", image: "/assets/bestiaire/varietes/scarabosse-dore.webp" },
        {"name":"Scapé l'Epée","image":"/assets/bestiaire/varietes/dofus-2280.webp"},
        {"name":"Scaramel le Fondant","image":"/assets/bestiaire/varietes/dofus-2283.webp"},
        {"name":"Scarfayss le Balafré","image":"/assets/bestiaire/varietes/dofus-2281.webp"},
        {"name":"Scarouarze l'Epopée","image":"/assets/bestiaire/varietes/scarafeuille-rouge.webp"}
      ]
    },
    wabbit: {
      items: [
        {"name":"Wobot","image":"/assets/bestiaire/varietes/dofus-181.webp"},
        {"name":"Wobot Kiafin","image":"/assets/bestiaire/varietes/dofus-3462.webp"},
        {"name":"Tiwobot","image":"/assets/bestiaire/varietes/dofus-3474.webp"},
        { name: "Black Wabbit", image: "/assets/bestiaire/varietes/dofus-2403.webp" },
        { name: "Wo Wabbit", image: "/assets/bestiaire/varietes/wo-wabbit.webp" },
        { name: "Grand Pa Wabbit", image: "/assets/bestiaire/varietes/dofus-2498.webp" },
        { name: "Wabbit Squelette", image: "/assets/bestiaire/varietes/wabbit-squelette.webp" },
        { name: "Wa Wabbit", image: "/assets/bestiaire/varietes/wa-wabbit.webp" },
        { name: "Black Wo Wabbit", image: "/assets/bestiaire/varietes/black-wo-wabbit.webp" },
        { name: "Blanc Pa Wabbit", image: "/assets/bestiaire/varietes/blanc-pa-wabbit.webp" },
        { name: "Wabbit Vampire", image: "/assets/bestiaire/varietes/wabbit-vampire.webp" },
        { name: "Wabbit Fluo", image: "/assets/bestiaire/varietes/wabbit-fluo.webp" },
        { name: "Wabbit Céphale", image: "/assets/bestiaire/varietes/wabbit-cephale.webp" },
        { name: "Wabbit Garou", image: "/assets/bestiaire/varietes/wabbit-garou.webp" },
        { name: "Black Tiwabbit", image: "/assets/bestiaire/varietes/dofus-2402.webp" },
        { name: "Tiwabbit Kiafin", image: "/assets/bestiaire/varietes/dofus-2294.webp" },
        { name: "Tiwabbit", image: "/assets/bestiaire/varietes/tiwabbit.webp" },
        { name: "Black Wabbit Squelette", image: "/assets/bestiaire/varietes/black-wabbit-squelette.webp" },
        {"name":"Grandilok le Clameur","image":"/assets/bestiaire/varietes/dofus-2498.webp"},
        {"name":"Tiwa'Missou le Gateux","image":"/assets/bestiaire/varietes/dofus-2402.webp"},
        {"name":"Tiwalpé le Dévêtu","image":"/assets/bestiaire/varietes/dofus-2293.webp"},
        {"name":"Tiwoflan le Lâche","image":"/assets/bestiaire/varietes/dofus-2294.webp"},
        {"name":"Wabbitud le Constant","image":"/assets/bestiaire/varietes/dofus-2304.webp"},
        {"name":"Wagnagnah le Sanglant","image":"/assets/bestiaire/varietes/dofus-2403.webp"},
        {"name":"Watdogue le Bien Nommé","image":"/assets/bestiaire/varietes/dofus-2305.webp"},
        {"name":"Wokènrôl le Danseur","image":"/assets/bestiaire/varietes/dofus-2308.webp"}
      ]
    },
    bwork: {
      items: [
        {"name":"Larbin","image":"/assets/bestiaire/varietes/waven-429.webp"},
        {"name":"Larbin Monté","image":"/assets/bestiaire/varietes/waven-406.webp"},
        {"name":"Traqueur","image":"/assets/bestiaire/varietes/waven-466.webp"},
        {"name":"Grô Bwork","image":"/assets/bestiaire/varietes/waven-476.webp"},
        {"name":"Bwork parle-lave","image":"/assets/bestiaire/varietes/waven-376.webp"},
        {"name":"Bworkakorn","image":"/assets/bestiaire/varietes/waven-160.webp"},
        {"name":"Bworkokak","image":"/assets/bestiaire/varietes/waven-760.webp"},
        {"name":"Big Mama Bwork","image":"/assets/bestiaire/varietes/wakfu-5642.webp"},
        {"name":"Vieillarde Bwork","image":"/assets/bestiaire/varietes/wakfu-5643.webp"},
        {"name":"Mégabwork","image":"/assets/bestiaire/varietes/dofus-4541.webp"},
        {"name":"Médibwork","image":"/assets/bestiaire/varietes/dofus-4542.webp"},
        {"name":"Bizarbwork","image":"/assets/bestiaire/varietes/dofus-4543.webp"},
        {"name":"Krambwork","image":"/assets/bestiaire/varietes/dofus-4544.webp"},
        { name: "Bwork Mage", image: "/assets/bestiaire/varietes/dofus-2418.webp" },
        { name: "Bwork Archer", image: "/assets/bestiaire/varietes/dofus-2417.webp" },
        { name: "Bworker", image: "/assets/bestiaire/varietes/bworker.webp" },
        { name: "Mama Bwork", image: "/assets/bestiaire/varietes/mama-bwork.webp" },
        { name: "Bwork Élémental de Feu", image: "/assets/bestiaire/varietes/bwork-elemental-de-feu.webp" },
        { name: "Bwork Élémental d'Eau", image: "/assets/bestiaire/varietes/bwork-elemental-d-eau.webp" },
        { name: "Bwork Élémental d'Air", image: "/assets/bestiaire/varietes/bwork-elemental-d-air.webp" },
        { name: "Bwork Élémental de Terre", image: "/assets/bestiaire/varietes/bwork-elemental-de-terre.webp" },
        { name: "Kreuvète la Bwork Ingénue", image: "/assets/bestiaire/varietes/bwork-elemental-de-feu.webp" },
        { name: "Cybwork", image: "/assets/bestiaire/varietes/cybwork.webp" },
        {"name":"Barchwork le Multicolore","image":"/assets/bestiaire/varietes/dofus-2417.webp"},
        {"name":"Bworkasse le Dégoutant","image":"/assets/bestiaire/varietes/dofus-2416.webp"},
        {"name":"Bwormage le Respectueux","image":"/assets/bestiaire/varietes/dofus-2418.webp"}
      ]
    },
    crocodaille: {
      items: [
        {"name":"Crococask","image":"/assets/bestiaire/varietes/dofus-touch-3670.webp"},
        {"name":"Ancrocodaille","image":"/assets/bestiaire/varietes/dofus-touch-3668.webp"},
        {"name":"Crocoplumes","image":"/assets/bestiaire/varietes/dofus-touch-3669.webp"},
        {"name":"Crokipic","image":"/assets/bestiaire/varietes/dofus-touch-3667.webp"},
        {"name":"Kashkaille","image":"/assets/bestiaire/varietes/dofus-5807.webp"},
        {"name":"Voapah","image":"/assets/bestiaire/varietes/dofus-5808.webp"},
        {"name":"Caïguille","image":"/assets/bestiaire/varietes/dofus-5809.webp"},
        {"name":"Alashasss","image":"/assets/bestiaire/varietes/dofus-5810.webp"},
        {"name":"Cronnibal","image":"/assets/bestiaire/varietes/dofus-5811.webp"},
        { name: "Chef Crocodaille", image: "/assets/bestiaire/varietes/dofus-2428.webp" },
        {"name":"Crok le Beau","image":"/assets/bestiaire/varietes/dofus-2428.webp"},
        {"name":"Crolnareff l'Exilé","image":"/assets/bestiaire/varietes/dofus-2439.webp"}
      ]
    },
    chafer: {
      items: [
        {"name":"Proctoss","image":"/assets/bestiaire/varietes/waven-191.webp"},
        {"name":"Picoss","image":"/assets/bestiaire/varietes/waven-198.webp"},
        {"name":"Arbatarba","image":"/assets/bestiaire/varietes/waven-121.webp"},
        {"name":"Blockmort","image":"/assets/bestiaire/varietes/waven-845.webp"},
        {"name":"Châtreuse","image":"/assets/bestiaire/varietes/waven-322.webp"},
        {"name":"Crogneur","image":"/assets/bestiaire/varietes/waven-193.webp"},
        {"name":"Kasimordo","image":"/assets/bestiaire/varietes/waven-442.webp"},
        { name: "Chafer Invisible", image: "/assets/bestiaire/varietes/dofus-2321.webp" },
        { name: "Chafer Lancier", image: "/assets/bestiaire/varietes/dofus-2322.webp" },
        { name: "Chafer Archer", image: "/assets/bestiaire/varietes/dofus-2320.webp" },
        { name: "Chafer d'Élite", image: "/assets/bestiaire/varietes/dofus-2422.webp" },
        { name: "Chafer Fantassin", image: "/assets/bestiaire/varietes/dofus-2421.webp" },
        { name: "Chafer Rōnin", image: "/assets/bestiaire/varietes/chafer-ronin.webp" },
        { name: "Chafer Draugr", image: "/assets/bestiaire/varietes/dofus-2589.webp" },
        { name: "Chafer Primitif", image: "/assets/bestiaire/varietes/chafer-primitif.webp" },
        { name: "Kruorre le Chafer Haï", image: "/assets/bestiaire/varietes/dofus-2421.webp" },
        {"name":"Chafalfer l'Optimiste","image":"/assets/bestiaire/varietes/dofus-2321.webp"},
        {"name":"Chafemal le Bagarreur","image":"/assets/bestiaire/varietes/dofus-2319.webp"},
        {"name":"Chaffoin le Sournois","image":"/assets/bestiaire/varietes/dofus-2421.webp"},
        {"name":"Chafmarcel le Fêtard","image":"/assets/bestiaire/varietes/dofus-2320.webp"},
        {"name":"Chafrit le Barbare","image":"/assets/bestiaire/varietes/dofus-2422.webp"},
        {"name":"Chalan le Commerçant","image":"/assets/bestiaire/varietes/dofus-2322.webp"},
        {"name":"Ougaould le Parasite","image":"/assets/bestiaire/varietes/dofus-2589.webp"},
      ]
    },
    koalak: {
      items: [
        { name: "Koalak Sanguin", image: "/assets/bestiaire/varietes/dofus-2519.webp" },
        { name: "Koalak Immature", image: "/assets/bestiaire/varietes/dofus-2517.webp" },
        { name: "Guerrier Koalak", image: "/assets/bestiaire/varietes/dofus-2497.webp" },
        { name: "Koalak Indigo", image: "/assets/bestiaire/varietes/dofus-2509.webp" },
        { name: "Koalak Coco", image: "/assets/bestiaire/varietes/dofus-2513.webp" },
        { name: "Koalak Griotte", image: "/assets/bestiaire/varietes/dofus-2516.webp" },
        { name: "Koalak Reinette", image: "/assets/bestiaire/varietes/dofus-2518.webp" },
        { name: "Mama Koalak", image: "/assets/bestiaire/varietes/dofus-2528.webp" },
        { name: "Koalak Farouche", image: "/assets/bestiaire/varietes/dofus-2514.webp" },
        { name: "Maître Koalak", image: "/assets/bestiaire/varietes/dofus-2531.webp" },
        { name: "Chevaucheur Koalak", image: "/assets/bestiaire/varietes/dofus-2429.webp" },
        { name: "Momie Koalak", image: "/assets/bestiaire/varietes/dofus-2534.webp" },
        { name: "Fossoyeur Koalak", image: "/assets/bestiaire/varietes/dofus-2482.webp" },
        { name: "Koalak Forestier", image: "/assets/bestiaire/varietes/dofus-2515.webp" },
        {"name":"Doktopuss le Maléfique","image":"/assets/bestiaire/varietes/dofus-2442.webp"},
        {"name":"Drakolage le Tentateur","image":"/assets/bestiaire/varietes/dofus-2462.webp"},
        {"name":"Faufoll la Joyeuse","image":"/assets/bestiaire/varietes/dofus-2567.webp"},
        {"name":"Fossamoel le Juteux","image":"/assets/bestiaire/varietes/dofus-2482.webp"},
        {"name":"Guerrite le Veilleur","image":"/assets/bestiaire/varietes/dofus-2497.webp"},
        {"name":"Koakofrui le Confit","image":"/assets/bestiaire/varietes/dofus-2516.webp"},
        {"name":"Koalaboi le Calorifère","image":"/assets/bestiaire/varietes/dofus-2514.webp"},
        {"name":"Koalastrof la Naturelle","image":"/assets/bestiaire/varietes/dofus-2517.webp"},
        {"name":"Koalvissie le Chauve","image":"/assets/bestiaire/varietes/dofus-2519.webp"},
        {"name":"Koamaembair le Coulant","image":"/assets/bestiaire/varietes/dofus-2513.webp"},
        {"name":"Koamag'oel le Défiguré","image":"/assets/bestiaire/varietes/dofus-2429.webp"},
        {"name":"Koarmit la Batracienne","image":"/assets/bestiaire/varietes/dofus-2518.webp"},
        {"name":"Koaskette la Chapelière","image":"/assets/bestiaire/varietes/dofus-2509.webp"},
        {"name":"Koasossyal le Psychopathe","image":"/assets/bestiaire/varietes/dofus-2515.webp"},
        {"name":"Maître Koantik le Théoricien","image":"/assets/bestiaire/varietes/dofus-2531.webp"},
        {"name":"Mamakomou l'Âge","image":"/assets/bestiaire/varietes/dofus-2528.webp"},
        {"name":"Momikonos la Bandelette","image":"/assets/bestiaire/varietes/dofus-2534.webp"},
        {"name":"Pékeutar le Tireur","image":"/assets/bestiaire/varietes/dofus-2271.webp"},
        {"name":"Piradain le Pingre","image":"/assets/bestiaire/varietes/dofus-2270.webp"},
        {"name":"Wara l'Amer","image":"/assets/bestiaire/varietes/dofus-2307.webp"},
        {"name":"Warkolad l'Etreinte","image":"/assets/bestiaire/varietes/dofus-2306.webp"}
      ]
    },
    blop: {
      items: [
        { name: "Blop Coco", image: "/assets/bestiaire/varietes/blop-coco.webp" },
        { name: "Blop Indigo", image: "/assets/bestiaire/varietes/blop-indigo.webp" },
        { name: "Blop Griotte", image: "/assets/bestiaire/varietes/blop-griotte.webp" },
        { name: "Blop Reinette", image: "/assets/bestiaire/varietes/blop-reinette.webp" },
        { name: "Blopignon", image: "/assets/bestiaire/varietes/blopignon.webp" },
        { name: "Blop Multicolore Royal", image: "/assets/bestiaire/varietes/blop-multicolore-royal.webp" },
        { name: "Blop Dylan", image: "/assets/bestiaire/varietes/blop-dylan.webp" },
        { name: "Blop Tambourrin", image: "/assets/bestiaire/varietes/blop-tambourrin.webp" },
        { name: "Blopgang Amadeus Blopzart", image: "/assets/bestiaire/varietes/blopgang-amadeus-blopzart.webp" },
        { name: "Blopale le scintillant", image: "/assets/bestiaire/varietes/blopale-le-scintillant.webp" },
        { name: "Blop Flûtiste", image: "/assets/bestiaire/varietes/blop-flutiste.webp" },
        { name: "Biblop Indigo", image: "/assets/bestiaire/varietes/dofus-2396.webp" },
        { name: "Biblop Coco", image: "/assets/bestiaire/varietes/dofus-2399.webp" },
        { name: "Biblop Griotte", image: "/assets/bestiaire/varietes/dofus-2400.webp" },
        { name: "Biblop Reinette", image: "/assets/bestiaire/varietes/dofus-2401.webp" },
        { name: "Gloutoblop", image: "/assets/bestiaire/varietes/gloutoblop.webp" },
        { name: "Tronkoblop", image: "/assets/bestiaire/varietes/tronkoblop.webp" },
        {"name":"Bi le Partageur","image":"/assets/bestiaire/varietes/dofus-2400.webp"},
        {"name":"Bilvoezé le Bonimenteur","image":"/assets/bestiaire/varietes/dofus-2399.webp"},
        {"name":"Bistou le Quêteur","image":"/assets/bestiaire/varietes/dofus-2396.webp"},
        {"name":"Bistou le Rieur","image":"/assets/bestiaire/varietes/dofus-2401.webp"},
        {"name":"Blof l'Apathique","image":"/assets/bestiaire/varietes/dofus-2407.webp"},
        {"name":"Bloporte le Veule","image":"/assets/bestiaire/varietes/dofus-2406.webp"},
        {"name":"Blordur l'Infect","image":"/assets/bestiaire/varietes/dofus-2405.webp"},
        {"name":"Blorie l'Assourdissante","image":"/assets/bestiaire/varietes/dofus-2404.webp"}
      ]
    },
    craqueleur: {
      items: [
        {"name":"Craquebille","image":"/assets/bestiaire/varietes/waven-397.webp"},
        {"name":"Craquasseur","image":"/assets/bestiaire/varietes/waven-14.webp"},
        {"name":"Craqueroc","image":"/assets/bestiaire/varietes/waven-506.webp"},
        {"name":"Croqueur","image":"/assets/bestiaire/varietes/waven-465.webp"},
        {"name":"Craqueleur Erodé","image":"/assets/bestiaire/varietes/waven-48.webp"},
        {"name":"Craquelame","image":"/assets/bestiaire/varietes/dofus-touch-3820.webp"},
        {"name":"Élémenterre","image":"/assets/bestiaire/varietes/dofus-4570.webp"},
        { name: "Craqueleur des Plaines", image: "/assets/bestiaire/varietes/dofus-2438.webp" },
        { name: "Craqueleur Légendaire", image: "/assets/bestiaire/varietes/craqueleur-legendaire.webp" },
        { name: "Craqueleur de Glace", image: "/assets/bestiaire/varietes/craqueleur-de-glace.webp" },
        { name: "Craqueleur Poli", image: "/assets/bestiaire/varietes/dofus-2561.webp" },
        { name: "Craqueleur Cavernicole", image: "/assets/bestiaire/varietes/dofus-2436.webp" },
        { name: "Craqueleur ancestral", image: "/assets/bestiaire/varietes/dofus-2543.webp" },
        { name: "Craqueboule", image: "/assets/bestiaire/varietes/dofus-2326.webp" },
        { name: "Kirboule l'Érodé", image: "/assets/bestiaire/varietes/dofus-2438.webp" },
        { name: "Craquelourd", image: "/assets/bestiaire/varietes/dofus-2543.webp" },
        { name: "Craquelope", image: "/assets/bestiaire/varietes/craquelope.webp" },
        {"name":"Crakmitaine le Faucheur","image":"/assets/bestiaire/varietes/dofus-2436.webp"},
        {"name":"Cramikaz le Suicidaire","image":"/assets/bestiaire/varietes/dofus-2438.webp"},
        {"name":"Craquecrac l'Endurant","image":"/assets/bestiaire/varietes/dofus-2543.webp"},
        {"name":"Craquetuss le Piquant","image":"/assets/bestiaire/varietes/dofus-2326.webp"}
      ]
    },
    bitouf: {
      items: [
        { name: "Bitouf des Plaines", image: "/assets/bestiaire/varietes/dofus-2547.webp" },
        { name: "Bitouf Aérien", image: "/assets/bestiaire/varietes/dofus-2382.webp" },
        { name: "Bitouf Sombre", image: "/assets/bestiaire/varietes/dofus-2546.webp" }
      ]
    },
    blero: {
      items: [
        { name: "Blérom", image: "/assets/bestiaire/varietes/blerom.webp" },
        { name: "Blérauve", image: "/assets/bestiaire/varietes/blerauve.webp" },
        { name: "Wolvero", image: "/assets/bestiaire/varietes/wolvero.webp" },
        { name: "Croleur", image: "/assets/bestiaire/varietes/croleur.webp" },
        { name: "Fleuro", image: "/assets/bestiaire/varietes/fleuro.webp" },
        { name: "Blérice", image: "/assets/bestiaire/varietes/blerice.webp" }
      ]
    },
    corbac: {
      items: [
        {"name":"Capsaaloocke","image":"/assets/bestiaire/varietes/dofus-4572.webp"},
        { name: "Corbac Apprivoisé", image: "/assets/bestiaire/varietes/corbac-apprivoise.webp" },
        { name: "Corbac Chef", image: "/assets/bestiaire/varietes/dofus-2437.webp" },
        { name: "Buveur", image: "/assets/bestiaire/varietes/buveur.webp" },
        { name: "Renarbo", image: "/assets/bestiaire/varietes/renarbo.webp" },
        {"name":"Corpat le Vampire","image":"/assets/bestiaire/varietes/dofus-2437.webp"}
      ]
    },
    mansot: {
      items: [
        { name: "Fu Mansot", image: "/assets/bestiaire/varietes/fu-mansot.webp" },
        { name: "Tox le Mansot", image: "/assets/bestiaire/varietes/shamansot.webp" },
        { name: "Timansot", image: "/assets/bestiaire/varietes/timansot.webp" },
        { name: "Shamansot", image: "/assets/bestiaire/varietes/shamansot.webp" },
        { name: "Mansobèse", image: "/assets/bestiaire/varietes/mansobese.webp" },
        { name: "Mamansot", image: "/assets/bestiaire/varietes/mamansot.webp" }
      ]
    },
    crustorail: {
      items: [
        { name: "Crustorail Kouraçao", image: "/assets/bestiaire/varietes/dofus-2557.webp" },
        { name: "Crustorail Malibout", image: "/assets/bestiaire/varietes/dofus-2558.webp" },
        { name: "Crustorail Passaoh", image: "/assets/bestiaire/varietes/dofus-2560.webp" },
        { name: "Crustorail Morito", image: "/assets/bestiaire/varietes/dofus-2559.webp" }
      ]
    },
    pandikaze: {
      items: [
        { name: "Vaurien Pandikaze", image: "/assets/bestiaire/varietes/vaurien-pandikaze.webp" },
      ]
    },
    pichon: {
      items: [
        { name: "Pichon Orange", image: "/assets/bestiaire/varietes/dofus-2340.webp" },
        { name: "Pichon Bleu", image: "/assets/bestiaire/varietes/dofus-2338.webp" },
        { name: "Pichon Blanc", image: "/assets/bestiaire/varietes/dofus-2346.webp" },
        { name: "Pichon Vert", image: "/assets/bestiaire/varietes/dofus-2272.webp" },
        { name: "Pichon Kloune", image: "/assets/bestiaire/varietes/pichon-kloune.webp" },
        { name: "Mob l'Éponge", image: "/assets/bestiaire/varietes/mob-l-eponge.webp" },
        {"name":"Pichakoté le Dégoutant","image":"/assets/bestiaire/varietes/dofus-2272.webp"},
        {"name":"Pichdourse le Puissant","image":"/assets/bestiaire/varietes/dofus-2338.webp"},
        {"name":"Pichduitre le Totem","image":"/assets/bestiaire/varietes/dofus-2346.webp"},
        {"name":"Pichtoire l'Erudit","image":"/assets/bestiaire/varietes/dofus-2340.webp"}
      ]
    },
    piou: {
      items: [
        { name: "Piou Violet", image: "/assets/bestiaire/varietes/dofus-2347.webp" },
        { name: "Piou Rouge", image: "/assets/bestiaire/varietes/dofus-2344.webp" },
        { name: "Piou Vert", image: "/assets/bestiaire/varietes/dofus-2345.webp" },
        { name: "Piou Bleu", image: "/assets/bestiaire/varietes/dofus-2341.webp" },
        { name: "Piou Rose", image: "/assets/bestiaire/varietes/dofus-2343.webp" },
        { name: "Piou Jaune", image: "/assets/bestiaire/varietes/dofus-2342.webp" },
        { name: "Pioussère", image: "/assets/bestiaire/varietes/dofus-2344.webp" },
        {"name":"Pioufe la Maquillée","image":"/assets/bestiaire/varietes/dofus-2343.webp"},
        {"name":"Pioukas la Plante","image":"/assets/bestiaire/varietes/dofus-2345.webp"},
        {"name":"Pioulbrineur le Mercenaire","image":"/assets/bestiaire/varietes/dofus-2342.webp"},
        {"name":"Pioulette la Coquine","image":"/assets/bestiaire/varietes/dofus-2344.webp"},
        {"name":"Pioussokrim le Délétère","image":"/assets/bestiaire/varietes/dofus-2347.webp"},
        {"name":"Pioustone le Problème","image":"/assets/bestiaire/varietes/dofus-2341.webp"}
      ]
    },
    dragodinde: {
      items: [
        { name: "Dragodinde amande sauvage", image: "/assets/bestiaire/varietes/dofus-2379.webp" },
        { name: "Dragodinde rousse sauvage", image: "/assets/bestiaire/varietes/dofus-2465.webp" },
        { name: "Dragodinde dorée sauvage", image: "/assets/bestiaire/varietes/dragodinde-doree-sauvage.webp" },
        { name: "Dragodinde de Nowel", image: "/assets/bestiaire/varietes/dragodinde-de-nowel.webp" },
        {"name":"Draglida la Disparue","image":"/assets/bestiaire/varietes/dofus-2379.webp"},
        {"name":"Dragnoute l'Irascible","image":"/assets/bestiaire/varietes/dofus-2465.webp"}
      ]
    },
    dragoeuf: {
      items: [
        {"name":"Dragmatique","image":"/assets/bestiaire/varietes/dofus-5805.webp"},
        {"name":"Dragoss Protéiforme","image":"/assets/bestiaire/varietes/dofus-5820.webp"},
        { name: "Dragoeuf Calcaire", image: "/assets/bestiaire/varietes/dofus-2377.webp" },
        { name: "Dragoeuf Argile", image: "/assets/bestiaire/varietes/dofus-2450.webp" },
        { name: "Dragoeuf Ardoise", image: "/assets/bestiaire/varietes/dofus-2372.webp" },
        { name: "Dragoeuf Charbon", image: "/assets/bestiaire/varietes/dofus-2449.webp" },
        { name: "Dragoss Charbon", image: "/assets/bestiaire/varietes/dofus-2458.webp" },
        { name: "Dragoss Calcaire", image: "/assets/bestiaire/varietes/dofus-2454.webp" },
        { name: "Dragoss Argile", image: "/assets/bestiaire/varietes/dofus-2456.webp" },
        { name: "Dragoss Ardoise", image: "/assets/bestiaire/varietes/dofus-2460.webp" },
        { name: "Dragoeuf Albâtre", image: "/assets/bestiaire/varietes/dragoeuf-albatre.webp" },
        { name: "Dragoeuf ténébreux", image: "/assets/bestiaire/varietes/dragoeuf-tenebreux.webp" },
        { name: "Dragoeuf échaudé", image: "/assets/bestiaire/varietes/dragoeuf-echaude.webp" },
        { name: "Dragoeuf lacustre", image: "/assets/bestiaire/varietes/dragoeuf-lacustre.webp" },
        { name: "Dragoeuf forestier", image: "/assets/bestiaire/varietes/dragoeuf-forestier.webp" },
        {"name":"Dragdikal le Décisif","image":"/assets/bestiaire/varietes/dofus-2464.webp"},
        {"name":"Drageaufol la Joyeuse","image":"/assets/bestiaire/varietes/dofus-2460.webp"},
        {"name":"Dragioli le Succulent","image":"/assets/bestiaire/varietes/dofus-2459.webp"},
        {"name":"Dragkouine la Déguisée","image":"/assets/bestiaire/varietes/dofus-2450.webp"},
        {"name":"Dragminster le Magicien","image":"/assets/bestiaire/varietes/dofus-2454.webp"},
        {"name":"Dragmoclaiss le Fataliste","image":"/assets/bestiaire/varietes/dofus-2372.webp"},
        {"name":"Dragnostik le Sceptique","image":"/assets/bestiaire/varietes/dofus-2449.webp"},
        {"name":"Dragobert le Monarque","image":"/assets/bestiaire/varietes/dofus-2452.webp"},
        {"name":"Dragonienne l'Econome","image":"/assets/bestiaire/varietes/dofus-2461.webp"},
        {"name":"Dragstayr le Fonceur","image":"/assets/bestiaire/varietes/dofus-2377.webp"},
        {"name":"Dragtarus le Bellâtre","image":"/assets/bestiaire/varietes/dofus-2456.webp"},
        {"name":"Draquetteur le Voleur","image":"/assets/bestiaire/varietes/dofus-2458.webp"}
      ]
    },
    gloursons: {
      items: [
        { name: "Gloursaya", image: "/assets/bestiaire/varietes/gloursaya.webp" },
        { name: "Glourséleste", image: "/assets/bestiaire/varietes/glourseleste.webp" },
        { name: "Viti Glourson", image: "/assets/bestiaire/varietes/viti-glourson.webp" },
        { name: "Glourmand", image: "/assets/bestiaire/varietes/glourmand.webp" },
        { name: "Glouragan", image: "/assets/bestiaire/varietes/glouragan.webp" },
        { name: "Glourdorak", image: "/assets/bestiaire/varietes/glourdorak.webp" },
        { name: "Glourson Guimauve", image: "/assets/bestiaire/varietes/glourson-guimauve.webp" },
        { name: "Apériglours", image: "/assets/bestiaire/varietes/aperiglours.webp" },
        { name: "Boulglours", image: "/assets/bestiaire/varietes/boulglours.webp" },
        { name: "Meliglours", image: "/assets/bestiaire/varietes/meliglours.webp" }
      ]
    },
    givrefoux: {
      items: [
        { name: "Yokaï Givrefoux", image: "/assets/bestiaire/varietes/yokai-givrefoux.webp" },
        { name: "Maho Givrefoux", image: "/assets/bestiaire/varietes/maho-givrefoux.webp" },
        { name: "Soryo Givrefoux", image: "/assets/bestiaire/varietes/soryo-givrefoux.webp" },
        { name: "Yomi Givrefoux", image: "/assets/bestiaire/varietes/yomi-givrefoux.webp" },
        { name: "Fuji Givrefoux", image: "/assets/bestiaire/varietes/fuji-givrefoux-nourriciere.webp" },
        { name: "Kami Givrefoux", image: "/assets/bestiaire/varietes/kami-givrefoux.webp" }
      ]
    },
    larves: {
      items: [
        { name: "Larve Bleue", image: "/assets/bestiaire/varietes/dofus-2574.webp" },
        { name: "Larve Verte", image: "/assets/bestiaire/varietes/dofus-2332.webp" },
        { name: "Larve Orange", image: "/assets/bestiaire/varietes/dofus-2331.webp" },
        { name: "Larve Dorée", image: "/assets/bestiaire/varietes/larve-doree.webp" },
        { name: "Shin Larve", image: "/assets/bestiaire/varietes/shin-larve.webp" },
        { name: "Larve Saphir", image: "/assets/bestiaire/varietes/larve-saphir.webp" },
        { name: "Larve Rubis", image: "/assets/bestiaire/varietes/larve-rubis.webp" },
        { name: "Larve Émeraude", image: "/assets/bestiaire/varietes/larve-emeraude.webp" },
        { name: "Larve Jaune", image: "/assets/bestiaire/varietes/dofus-2339.webp" },
        {"name":"Larchimaide la Poussée","image":"/assets/bestiaire/varietes/dofus-2332.webp"},
        {"name":"Larvapstrè le Subjectif","image":"/assets/bestiaire/varietes/dofus-2331.webp"},
        {"name":"Larvomatik le Propre","image":"/assets/bestiaire/varietes/dofus-2339.webp"},
        {"name":"Larvonika l'Instrument","image":"/assets/bestiaire/varietes/dofus-2574.webp"}
      ]
    },
    sanglier: {
      items: [
        { name: "Sanglier des Plaines", image: "/assets/bestiaire/varietes/dofus-2279.webp" },
        { name: "Sanglier fouisseur", image: "/assets/bestiaire/varietes/dofus-2353.webp" }
      ]
    },
    gligli: {
      items: [
        { name: "Gliglibido", image: "/assets/bestiaire/varietes/gliglibido.webp" },
        { name: "Gliglidoudur", image: "/assets/bestiaire/varietes/gliglidoudur.webp" },
        { name: "Gliglitch", image: "/assets/bestiaire/varietes/gliglitch.webp" },
        { name: "Gliglicérin", image: "/assets/bestiaire/varietes/gliglicerin.webp" }
      ]
    },
    prespic: {
      items: [
        { name: "Notic le Prespic", image: "/assets/bestiaire/varietes/notic-le-prespic.webp" }
      ]
    },
    moskito: {
      items: [
        { name: "Moskito Parasite", image: "/assets/bestiaire/varietes/dofus-2336.webp" }
      ]
    },
    truche: {
      items: [
        { name: "Léo Truche", image: "/assets/bestiaire/varietes/leo-truche.webp" },
        { name: "Gruche", image: "/assets/bestiaire/varietes/gruche.webp" },
        { name: "Truchmuche", image: "/assets/bestiaire/varietes/leo-truche.webp" },
        { name: "Truchideur", image: "/assets/bestiaire/varietes/truchideur.webp" },
        { name: "Truchtine", image: "/assets/bestiaire/varietes/truchtine.webp" },
        { name: "Truchon", image: "/assets/bestiaire/varietes/truchon.webp" }
      ]
    },
    porkass: {
      items: [
        { name: "Cavalier Porkass", image: "/assets/bestiaire/varietes/dofus-2420.webp" },
        { name: "Berger Porkass", image: "/assets/bestiaire/varietes/dofus-2397.webp" },
        { name: "Éclaireur Porkass", image: "/assets/bestiaire/varietes/dofus-2325.webp" },
        {"name":"Cavordemal le Sorcier","image":"/assets/bestiaire/varietes/dofus-2420.webp"},
        {"name":"Chonstip la Passagère","image":"/assets/bestiaire/varietes/dofus-2325.webp"},
        {"name":"Porfavor le Quémandeur","image":"/assets/bestiaire/varietes/dofus-2397.webp"},
        {"name":"Sampi l'Eternel","image":"/assets/bestiaire/varietes/dofus-2279.webp"}
      ]
    },
    porcos: {
      items: [
        {"name":"Disciple Cochonnet","image":"/assets/bestiaire/varietes/waven-505.webp"},
        {"name":"Soldat Tripoux","image":"/assets/bestiaire/varietes/waven-907.webp"},
        {"name":"Graton","image":"/assets/bestiaire/varietes/waven-126.webp"},
        {"name":"Mortadella","image":"/assets/bestiaire/varietes/waven-677.webp"},
        {"name":"Instructeur Cochon","image":"/assets/bestiaire/varietes/waven-172.webp"},
        {"name":"Coppa le Copain","image":"/assets/bestiaire/varietes/waven-155.webp"},
        {"name":"Guerrier Boudeur","image":"/assets/bestiaire/varietes/waven-857.webp"},
        {"name":"Don Duss Ang","image":"/assets/bestiaire/varietes/dofus-600.webp"},
        {"name":"Don Dorgan","image":"/assets/bestiaire/varietes/dofus-601.webp"},
        { name: "Trafiquant Porcos", image: "/assets/bestiaire/varietes/dofus-2325.webp" },
        { name: "Porcos pandalien", image: "/assets/bestiaire/varietes/porcos-pandalien.webp" },
        {"name":"Farlon l'Enfant","image":"/assets/bestiaire/varietes/dofus-2432.webp"},
        {"name":"Porsalé le Râleur","image":"/assets/bestiaire/varietes/dofus-2325.webp"}
      ]
    },
    scordion: {
      items: [
        { name: "Scordion Bleu", image: "/assets/bestiaire/varietes/scordion-bleu.webp" }
      ]
    },
    fennex: {
      items: [
        { name: "Fennex Pimenté", image: "/assets/bestiaire/varietes/fennex-pimente.webp" }
      ]
    },
    gobelins: {
      items: [
        {"name":"Gobichon","image":"/assets/bestiaire/varietes/dofus-6900.webp"},
        {"name":"Gobaliste","image":"/assets/bestiaire/varietes/dofus-6901.webp"},
        {"name":"Gobaladée","image":"/assets/bestiaire/varietes/dofus-6902.webp"},
        {"name":"Marôdeur","image":"/assets/bestiaire/varietes/dofus-2935.webp"},
        {"name":"Perkü","image":"/assets/bestiaire/varietes/dofus-2936.webp"},
        {"name":"Courtilieur","image":"/assets/bestiaire/varietes/dofus-2937.webp"},
        { name: "Marzwel le Gobelin", image: "/assets/bestiaire/varietes/dofus-2494.webp" },
        { name: "Gobelin Sapeur", image: "/assets/bestiaire/varietes/gobelin-sapeur.webp" },
        { name: "Gobelin Ouilleur", image: "/assets/bestiaire/varietes/gobelin-ouilleur.webp" },
        { name: "Gobelin Piocheur", image: "/assets/bestiaire/varietes/gobelin-piocheur.webp" },
        {"name":"Chevaustine le Reconstruit","image":"/assets/bestiaire/varietes/dofus-2430.webp"},
        {"name":"Gobstiniais le Têtu","image":"/assets/bestiaire/varietes/dofus-2494.webp"}
      ]
    },
    cacterre: {
      items: [
        { name: "Cactiflore", image: "/assets/bestiaire/varietes/cactiflore.webp" },
        { name: "Cactana", image: "/assets/bestiaire/varietes/cactana.webp" },
        { name: "Cactoblongo", image: "/assets/bestiaire/varietes/cactoblongo.webp" },
        { name: "Pampactus", image: "/assets/bestiaire/varietes/pampactus.webp" },
        { name: "Lévito", image: "/assets/bestiaire/varietes/levito.webp" },
        { name: "El Piko", image: "/assets/bestiaire/varietes/el-piko.webp" },
        { name: "Scorpique", image: "/assets/bestiaire/varietes/scorpique.webp" },
        { name: "Tartanque", image: "/assets/bestiaire/varietes/tartanque.webp" },
        { name: "Cactiflore (Wakfu)", image: "/assets/bestiaire/varietes/cactiflore-wakfu.webp" },
        { name: "Pampactus (Wakfu)", image: "/assets/bestiaire/varietes/pampactus-wakfu.webp" },
        { name: "Cactoblong", image: "/assets/bestiaire/varietes/cactoblong.webp" },
        { name: "Piktus", image: "/assets/bestiaire/varietes/piktus.webp" }
      ]
    },
    "boo": {
      "title": "Boo",
      "items": [
        {"name":"Boostif l'Affamé","image":"/assets/bestiaire/varietes/dofus-2549.webp"}
      ]
    },
    "dopeul": {
      "title": "Dopeul",
      "items": [
        {"name":"Aboub","image":"/assets/bestiaire/varietes/dofus-2384.webp"},
        {"name":"Amlub","image":"/assets/bestiaire/varietes/dofus-2391.webp"},
        {"name":"Codem","image":"/assets/bestiaire/varietes/dofus-2433.webp"},
        {"name":"Dopeul Bellaphone","image":"/assets/bestiaire/varietes/dopeul-bellaphone.webp"},
        {"name":"Gink","image":"/assets/bestiaire/varietes/dofus-2493.webp"},
        {"name":"Kirevam","image":"/assets/bestiaire/varietes/dofus-2508.webp"},
        {"name":"Let Emoliug","image":"/assets/bestiaire/varietes/dofus-2525.webp"},
        {"name":"Nebgib","image":"/assets/bestiaire/varietes/dofus-2539.webp"},
        {"name":"Nipul","image":"/assets/bestiaire/varietes/dofus-2540.webp"},
        {"name":"Osurc","image":"/assets/bestiaire/varietes/dofus-2585.webp"},
        {"name":"Susej","image":"/assets/bestiaire/varietes/dofus-2289.webp"},
        {"name":"Aboudbra le Porteur","image":"/assets/bestiaire/varietes/dofus-2384.webp"},
        {"name":"Ameur la Laide","image":"/assets/bestiaire/varietes/dofus-2391.webp"},
        {"name":"Codenlgaz le Problème","image":"/assets/bestiaire/varietes/dofus-2433.webp"},
        {"name":"Ginsenk le Stimulant","image":"/assets/bestiaire/varietes/dofus-2493.webp"},
        {"name":"Kiroyal le Sirupeux","image":"/assets/bestiaire/varietes/dofus-2508.webp"},
        {"name":"Let le Rond","image":"/assets/bestiaire/varietes/dofus-2525.webp"},
        {"name":"Nelvin le Boulet","image":"/assets/bestiaire/varietes/dofus-2539.webp"},
        {"name":"Nipulnislip l'Exhibitionniste","image":"/assets/bestiaire/varietes/dofus-2540.webp"},
        {"name":"Osuxion le Vampirique","image":"/assets/bestiaire/varietes/dofus-2585.webp"},
        {"name":"Susbewl l'Hypocrite","image":"/assets/bestiaire/varietes/dofus-2289.webp"}
      ]
    },
    "mulous": {
      "title": "Mulous",
      "items": [
        {"name":"Muloubard","image":"/assets/bestiaire/varietes/dofus-4866.webp"},
        {"name":"Cocholou","image":"/assets/bestiaire/varietes/dofus-4867.webp"},
        {"name":"Mulounoké","image":"/assets/bestiaire/varietes/dofus-4868.webp"},
        {"name":"Mergranlou","image":"/assets/bestiaire/varietes/dofus-4869.webp"},
        {"name":"Muloufok l'Hilarant","image":"/assets/bestiaire/varietes/dofus-2337.webp"}
      ]
    },
    "trooll": {
      "title": "Trooll",
      "items": [
        {"name":"Troolligark","image":"/assets/bestiaire/varietes/dofus-4538.webp"},
        {"name":"Troolléolé","image":"/assets/bestiaire/varietes/dofus-4539.webp"},
        {"name":"Troollogram","image":"/assets/bestiaire/varietes/dofus-4540.webp"},
        {"name":"Trooyé l'Oxydé","image":"/assets/bestiaire/varietes/dofus-2300.webp"}
      ]
    },
    "malter": {
      title: "Malters",
      items: [
        {"name":"Malalfa","image":"/assets/bestiaire/varietes/dofus-6873.webp"},
        {"name":"Malbois","image":"/assets/bestiaire/varietes/dofus-6874.webp"},
        {"name":"Malépik","image":"/assets/bestiaire/varietes/dofus-6872.webp"},
        {"name":"Maltrio","image":"/assets/bestiaire/varietes/dofus-6871.webp"},
        {"name":"Malzerb","image":"/assets/bestiaire/varietes/dofus-6864.webp"}
      ]
    },
    "armutin": {
      title: "Armutins",
      items: [
        {"name":"Frimar","image":"/assets/bestiaire/varietes/dofus-3390.webp"},
        {"name":"Karkanik","image":"/assets/bestiaire/varietes/dofus-3387.webp"},
        {"name":"Stalak","image":"/assets/bestiaire/varietes/dofus-3386.webp"},
        {"name":"Ventrublion","image":"/assets/bestiaire/varietes/dofus-3385.webp"},
        {"name":"Verglasseur","image":"/assets/bestiaire/varietes/dofus-3389.webp"}
      ]
    },
    "brikolereux": {
      title: "Brikoléreux",
      items: [
        {"name":"Brikoglours","image":"/assets/bestiaire/varietes/dofus-3405.webp"},
        {"name":"Kanimate","image":"/assets/bestiaire/varietes/dofus-3404.webp"},
        {"name":"Mansordide","image":"/assets/bestiaire/varietes/dofus-3406.webp"},
        {"name":"Mécanofoux","image":"/assets/bestiaire/varietes/dofus-3407.webp"},
        {"name":"Mérulor","image":"/assets/bestiaire/varietes/dofus-3408.webp"}
      ]
    },
    "necrotique": {
      title: "Nécrotiques",
      items: [
        {"name":"Éperfide","image":"/assets/bestiaire/varietes/dofus-3738.webp"},
        {"name":"Lucrane","image":"/assets/bestiaire/varietes/dofus-3737.webp"},
        {"name":"Morfrelon","image":"/assets/bestiaire/varietes/dofus-3739.webp"},
        {"name":"Puceronde","image":"/assets/bestiaire/varietes/dofus-3736.webp"},
        {"name":"Scoliopode","image":"/assets/bestiaire/varietes/dofus-3735.webp"}
      ]
    },
    "sidoas": {
      title: "Sidoas",
      items: [
        {"name":"Douzdoa","image":"/assets/bestiaire/varietes/dofus-5230.webp"},
        {"name":"Martoa","image":"/assets/bestiaire/varietes/dofus-5228.webp"},
        {"name":"Pikdoa","image":"/assets/bestiaire/varietes/dofus-5231.webp"},
        {"name":"Sherpoa","image":"/assets/bestiaire/varietes/dofus-5229.webp"}
      ]
    },
    "sinistros": {
      title: "Sinistros",
      items: [
        {"name":"Cycloïde","image":"/assets/bestiaire/varietes/dofus-3412.webp"},
        {"name":"Granduk","image":"/assets/bestiaire/varietes/dofus-3410.webp"},
        {"name":"Nocturlabe","image":"/assets/bestiaire/varietes/dofus-3415.webp"},
        {"name":"Sinistrofu","image":"/assets/bestiaire/varietes/dofus-3414.webp"},
        {"name":"Strigide","image":"/assets/bestiaire/varietes/dofus-3411.webp"}
      ]
    },
    "goules": {
      title: "Goules",
      items: [
        {"name":"Gouleton","image":"/assets/bestiaire/varietes/dofus-touch-3552.webp"},
        {"name":"Goulvernante","image":"/assets/bestiaire/varietes/dofus-touch-3550.webp"},
        {"name":"Goulgotier","image":"/assets/bestiaire/varietes/dofus-touch-3548.webp"},
        {"name":"Goulafre","image":"/assets/bestiaire/varietes/dofus-4877.webp"},
        {"name":"Gouligane","image":"/assets/bestiaire/varietes/dofus-4879.webp"},
        {"name":"Goultime","image":"/assets/bestiaire/varietes/dofus-4880.webp"},
        {"name":"Kérigoule","image":"/assets/bestiaire/varietes/dofus-4878.webp"},
        {"name":"Pipisteuse","image":"/assets/bestiaire/varietes/dofus-4881.webp"}
      ]
    },
    ribs: {
      title: "Ribs",
      items: [
        {"name":"Rib (Dofus)","image":"/assets/bestiaire/varietes/dofus-2276.webp"},
        {"name":"Ribibi le Cher","image":"/assets/bestiaire/varietes/dofus-2276.webp"}
      ]
    }
  };

  const getModeFromHash = (hash) => {
    if (hash === "#boss") return "boss";
    if (hash === "#creatures" || hash === "#familiers") return "familiers";
    return "";
  };

  window.KROSMOZ.bestiaryEngine({
    searchSection: "bestiaire",
    modes: ["monsters", "boss", "familiers"],
    getInitialMode: (hunter) => (hunter?.dataset.bestiaryMode === "boss" ? "boss" : "monsters"),
    initialModeData: (allPages, initialMode) => [{ mode: initialMode, pages: allPages }],
    modeFromHash: getModeFromHash,
    urlHash: (mode) => ({ monsters: "", boss: "#boss", familiers: "#creatures" }[mode]),
    getModeFromLink: (link) => getModeFromHash(link.hash) || "monsters",
    modeLabels: {
      monsters: {
        list: "Index des créatures",
        previous: "Monstres précédents",
        next: "Monstres suivants"
      },
      boss: {
        list: "Index des boss",
        previous: "Boss précédents",
        next: "Boss suivants"
      },
      familiers: {
        list: "Index des créatures",
        previous: "Créatures précédentes",
        next: "Créatures suivantes"
      }
    },
    gridLabel: "Retour à la grille du bestiaire",
    natureFallback: "Créature du Monde des Douze",
    entryExtra: ({ page, image, mode }) => ({
      thumbnailSrc: image?.getAttribute("srcset")?.match(/(\S+)\s+640w\b/)?.[1],
      era: page.dataset.bestiaryEra || "dofus",
      location: getEntryLocation(page),
      family: page.dataset.bestiaryFamily || ""
    }),
    popup: {
      eras: {
        images: {
          dofus: "/assets/bestiaire/era-dofus.webp",
          wakfu: "/assets/bestiaire/era-wakfu.webp",
          waven: "/assets/bestiaire/era-waven.webp",
          "dofus-touch": "/assets/bestiaire/era-dofus-touch.webp"
        },
        labels: {
          dofus: "DOFUS",
          wakfu: "WAKFU",
          waven: "WAVEN",
          "dofus-touch": "DOFUS Touch"
        },
        links: {
          dofus: "/pages/histoire/dofus-mmo",
          wakfu: "/pages/histoire/wakfu-mmo",
          waven: "/pages/histoire/waven-jeu",
          // DOFUS Touch ne possède pas encore de fiche dédiée.
          "dofus-touch": "/pages/histoire/dofus-mmo"
        },
        tooltip: (entry, game) => {
          const subject = entry.mode === "boss" ? "Ce boss est présent"
            : entry.mode === "familiers" ? "Ce compagnon est présent"
            : entry.family ? "Cette famille de monstres est présente"
            : "Ce monstre est présent";
          return `${subject} sur ${game}.`;
        },
        badges: (era) => {
          const games = (era || "dofus").split(/[\s,]+/)
            .flatMap((game) => game === "both" ? ["dofus", "wakfu"] : [game])
            .filter((game) => ["dofus", "wakfu", "waven", "dofus-touch"].includes(game));
          return games.length ? [...new Set(games)] : ["dofus"];
        }
      },
      varieties: {
        title: (entry) => FAMILY_VARIETIES[entry.family]?.title || entry.title,
        getFor: (entry) => FAMILY_VARIETIES[entry.family]?.items || null
      },
      panelTitle: (entry) => ({ boss: "Fiche boss", familiers: "Fiche compagnon" })[entry.mode] || "Fiche monstre",
      suggestions: true,
      fitSummary: false
    },
    search: {
      loadAllModes: true,
      field: "titleSearch",
      raceSafe: true,
      showFirstMatch: false,
      resultLabel: (count) => (count === 0 ? "Aucun résultat" : count === 1 ? "1 résultat" : `${count} résultats`)
    },
    transition: {
      async: true,
      flipTarget: (mode) => (mode === "boss" ? "wakfu" : "dofus"),
      outDelay: 420,
      inDelay: 420
    },
    transitionBgUrl: new URL("../../assets/bestiaire/backgrounds/bg-bestiaire.webp", location.href).href,
    syncLayoutOnModeSwitch: true,
    syncUrlOnDetailSwitch: true,
    legalNoticeLift: true
  });

  initBackToTop();
})();
