{
 "patcher": {
  "fileversion": 1,
  "appversion": {
   "major": 8,
   "minor": 6,
   "revision": 0,
   "architecture": "x64",
   "modernui": 1
  },
  "classnamespace": "box",
  "rect": [
   100,
   100,
   1000,
   640
  ],
  "openinpresentation": 1,
  "default_fontsize": 10.0,
  "default_fontface": 0,
  "default_fontname": "Arial",
  "gridonopen": 1,
  "gridsize": [
   8.0,
   8.0
  ],
  "devicewidth": 880.0,
  "description": "Éditeur de tablature guitare : import/export, lecture/écriture des clips MIDI",
  "boxes": [
   {
    "box": {
     "id": "thisdev",
     "maxclass": "newobj",
     "text": "live.thisdevice",
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "bang",
      "bang",
      ""
     ],
     "patching_rect": [
      20,
      20,
      90,
      22
     ]
    }
   },
   {
    "box": {
     "id": "m_init",
     "maxclass": "message",
     "text": "init",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      20,
      50,
      34,
      22
     ]
    }
   },
   {
    "box": {
     "id": "js",
     "maxclass": "newobj",
     "text": "js tablive.js",
     "numinlets": 2,
     "numoutlets": 4,
     "outlettype": [
      "",
      "",
      "",
      ""
     ],
     "patching_rect": [
      20,
      330,
      180,
      22
     ]
    }
   },
   {
    "box": {
     "id": "view",
     "maxclass": "jsui",
     "filename": "tabview.js",
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      ""
     ],
     "parameter_enable": 0,
     "patching_rect": [
      20,
      400,
      600,
      124
     ],
     "presentation": 1,
     "presentation_rect": [
      2,
      2,
      600,
      124
     ]
    }
   },
   {
    "box": {
     "id": "fretpad",
     "maxclass": "jsui",
     "filename": "fretpad.js",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "parameter_enable": 0,
     "patching_rect": [
      20,
      530,
      600,
      20
     ],
     "presentation": 1,
     "presentation_rect": [
      2,
      128,
      600,
      20
     ]
    }
   },
   {
    "box": {
     "id": "p_status",
     "maxclass": "newobj",
     "text": "prepend set",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      220,
      360,
      74,
      22
     ]
    }
   },
   {
    "box": {
     "id": "status",
     "maxclass": "message",
     "text": "Prêt",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      220,
      580,
      600,
      22
     ],
     "presentation": 1,
     "presentation_rect": [
      2,
      150,
      600,
      16
     ]
    }
   },
   {
    "box": {
     "id": "tuning",
     "maxclass": "live.menu",
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      "float"
     ],
     "parameter_enable": 1,
     "patching_rect": [
      220,
      20,
      100,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      662,
      4,
      96,
      15
     ],
     "varname": "Accordage",
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Accordage",
       "parameter_shortname": "Accordage",
       "parameter_type": 2,
       "parameter_enum": [
        "Standard",
        "Drop D",
        "Demi-ton bas",
        "Un ton bas",
        "Drop C",
        "DADGAD",
        "Open G",
        "Open D",
        "Open E",
        "7 cordes",
        "Basse 4"
       ],
       "parameter_mmax": 10,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        0
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "p_tuning",
     "maxclass": "newobj",
     "text": "prepend tuning",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      220,
      50,
      90,
      22
     ]
    }
   },
   {
    "box": {
     "id": "c_tuning",
     "maxclass": "comment",
     "text": "Accordage",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      330,
      20,
      60,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      606,
      2,
      56,
      18
     ]
    }
   },
   {
    "box": {
     "id": "capo",
     "maxclass": "live.numbox",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "float"
     ],
     "parameter_enable": 1,
     "patching_rect": [
      420,
      20,
      44,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      662,
      24,
      44,
      15
     ],
     "varname": "Capo",
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Capo",
       "parameter_shortname": "Capo",
       "parameter_type": 1,
       "parameter_unitstyle": 0,
       "parameter_mmin": 0,
       "parameter_mmax": 12,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        0
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "p_capo",
     "maxclass": "newobj",
     "text": "prepend capo",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      420,
      50,
      90,
      22
     ]
    }
   },
   {
    "box": {
     "id": "c_capo",
     "maxclass": "comment",
     "text": "Capo",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      470,
      20,
      50,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      606,
      22,
      56,
      18
     ]
    }
   },
   {
    "box": {
     "id": "bars",
     "maxclass": "live.numbox",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "float"
     ],
     "parameter_enable": 1,
     "patching_rect": [
      520,
      20,
      44,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      662,
      44,
      44,
      15
     ],
     "varname": "Mesures",
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Mesures",
       "parameter_shortname": "Mesures",
       "parameter_type": 1,
       "parameter_unitstyle": 0,
       "parameter_mmin": 1,
       "parameter_mmax": 256,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        4
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "p_bars",
     "maxclass": "newobj",
     "text": "prepend bars",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      520,
      50,
      90,
      22
     ]
    }
   },
   {
    "box": {
     "id": "c_bars",
     "maxclass": "comment",
     "text": "Mesures",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      570,
      20,
      50,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      606,
      42,
      56,
      18
     ]
    }
   },
   {
    "box": {
     "id": "viewbar",
     "maxclass": "live.numbox",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "float"
     ],
     "parameter_enable": 1,
     "patching_rect": [
      620,
      20,
      44,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      662,
      64,
      44,
      15
     ],
     "varname": "Vue",
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Vue",
       "parameter_shortname": "Vue",
       "parameter_type": 1,
       "parameter_unitstyle": 0,
       "parameter_mmin": 1,
       "parameter_mmax": 256,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        1
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "p_viewbar",
     "maxclass": "newobj",
     "text": "prepend viewbar",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      620,
      50,
      90,
      22
     ]
    }
   },
   {
    "box": {
     "id": "c_viewbar",
     "maxclass": "comment",
     "text": "Vue",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      670,
      20,
      50,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      606,
      62,
      56,
      18
     ]
    }
   },
   {
    "box": {
     "id": "b_import",
     "maxclass": "message",
     "text": "Importer…",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      20,
      120,
      90,
      22
     ],
     "presentation": 1,
     "presentation_rect": [
      606,
      106,
      74,
      18
     ]
    }
   },
   {
    "box": {
     "id": "t_b_import",
     "maxclass": "newobj",
     "text": "t b",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "bang"
     ],
     "patching_rect": [
      20,
      150,
      30,
      22
     ]
    }
   },
   {
    "box": {
     "id": "dlg_open",
     "maxclass": "newobj",
     "text": "opendialog",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "bang"
     ],
     "patching_rect": [
      20,
      180,
      70,
      22
     ]
    }
   },
   {
    "box": {
     "id": "p_load",
     "maxclass": "newobj",
     "text": "prepend loadfile",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      20,
      210,
      100,
      22
     ]
    }
   },
   {
    "box": {
     "id": "b_export",
     "maxclass": "message",
     "text": "Exporter…",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      150,
      120,
      90,
      22
     ],
     "presentation": 1,
     "presentation_rect": [
      684,
      106,
      74,
      18
     ]
    }
   },
   {
    "box": {
     "id": "t_b_export",
     "maxclass": "newobj",
     "text": "t b",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "bang"
     ],
     "patching_rect": [
      150,
      150,
      30,
      22
     ]
    }
   },
   {
    "box": {
     "id": "dlg_save",
     "maxclass": "newobj",
     "text": "savedialog",
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      ""
     ],
     "patching_rect": [
      150,
      180,
      70,
      22
     ]
    }
   },
   {
    "box": {
     "id": "p_save",
     "maxclass": "newobj",
     "text": "prepend savefile",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      150,
      210,
      100,
      22
     ]
    }
   },
   {
    "box": {
     "id": "b_write",
     "maxclass": "message",
     "text": "Vers le clip",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      280,
      120,
      90,
      22
     ],
     "presentation": 1,
     "presentation_rect": [
      606,
      128,
      74,
      18
     ]
    }
   },
   {
    "box": {
     "id": "t_b_write",
     "maxclass": "newobj",
     "text": "t b",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "bang"
     ],
     "patching_rect": [
      280,
      150,
      30,
      22
     ]
    }
   },
   {
    "box": {
     "id": "m_writeclip",
     "maxclass": "message",
     "text": "writeclip",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      280,
      180,
      70,
      22
     ]
    }
   },
   {
    "box": {
     "id": "b_read",
     "maxclass": "message",
     "text": "Depuis le clip",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      410,
      120,
      90,
      22
     ],
     "presentation": 1,
     "presentation_rect": [
      684,
      128,
      74,
      18
     ]
    }
   },
   {
    "box": {
     "id": "t_b_read",
     "maxclass": "newobj",
     "text": "t b",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "bang"
     ],
     "patching_rect": [
      410,
      150,
      30,
      22
     ]
    }
   },
   {
    "box": {
     "id": "m_readclip",
     "maxclass": "message",
     "text": "readclip",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      410,
      180,
      70,
      22
     ]
    }
   },
   {
    "box": {
     "id": "b_clear",
     "maxclass": "message",
     "text": "Effacer",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      540,
      120,
      90,
      22
     ],
     "presentation": 1,
     "presentation_rect": [
      606,
      150,
      74,
      16
     ]
    }
   },
   {
    "box": {
     "id": "t_b_clear",
     "maxclass": "newobj",
     "text": "t b",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "bang"
     ],
     "patching_rect": [
      540,
      150,
      30,
      22
     ]
    }
   },
   {
    "box": {
     "id": "m_clear",
     "maxclass": "message",
     "text": "clear",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      540,
      180,
      70,
      22
     ]
    }
   },
   {
    "box": {
     "id": "technique",
     "maxclass": "live.menu",
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      "float"
     ],
     "parameter_enable": 1,
     "patching_rect": [
      640,
      20,
      110,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      764,
      20,
      110,
      15
     ],
     "varname": "Technique",
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Technique",
       "parameter_shortname": "Technique",
       "parameter_type": 2,
       "parameter_enum": [
        "Aucune",
        "Hammer / Pull",
        "Slide",
        "Bend ½ ton",
        "Bend 1 ton",
        "Bend 1½ ton",
        "Bend 1 ton relâché",
        "Vibrato",
        "Palm mute",
        "Note morte"
       ],
       "parameter_mmax": 9,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        0
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "p_tech",
     "maxclass": "newobj",
     "text": "prepend tech",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      640,
      50,
      80,
      22
     ]
    }
   },
   {
    "box": {
     "id": "c_tech",
     "maxclass": "comment",
     "text": "Technique",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      640,
      0,
      160,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      764,
      2,
      110,
      18
     ]
    }
   },
   {
    "box": {
     "id": "bendrange",
     "maxclass": "live.numbox",
     "numinlets": 1,
     "numoutlets": 2,
     "outlettype": [
      "",
      "float"
     ],
     "parameter_enable": 1,
     "patching_rect": [
      760,
      20,
      44,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      826,
      42,
      44,
      15
     ],
     "varname": "Plage bend",
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Plage bend",
       "parameter_shortname": "Plage bend",
       "parameter_type": 1,
       "parameter_unitstyle": 0,
       "parameter_mmin": 1,
       "parameter_mmax": 48,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        2
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "p_bendrange",
     "maxclass": "newobj",
     "text": "prepend bendrange",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      760,
      50,
      110,
      22
     ]
    }
   },
   {
    "box": {
     "id": "c_bendrange",
     "maxclass": "comment",
     "text": "Plage bend",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      810,
      20,
      170,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      764,
      40,
      60,
      18
     ]
    }
   },
   {
    "box": {
     "id": "c_bendhint",
     "maxclass": "comment",
     "text": "en demi-tons, même valeur que sur l'instrument",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      810,
      40,
      170,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      764,
      60,
      112,
      40
     ]
    }
   },
   {
    "box": {
     "id": "chord",
     "maxclass": "live.menu",
     "numinlets": 1,
     "numoutlets": 3,
     "outlettype": [
      "",
      "",
      "float"
     ],
     "parameter_enable": 1,
     "patching_rect": [
      880,
      20,
      110,
      15
     ],
     "presentation": 1,
     "presentation_rect": [
      662,
      84,
      96,
      15
     ],
     "varname": "Accord",
     "saved_attribute_attributes": {
      "valueof": {
       "parameter_longname": "Accord",
       "parameter_shortname": "Accord",
       "parameter_type": 2,
       "parameter_enum": [
        "Note seule",
        "Do (C)",
        "Ré (D)",
        "Ré m (Dm)",
        "Mi (E)",
        "Mi m (Em)",
        "Fa (F)",
        "Sol (G)",
        "La (A)",
        "La m (Am)",
        "Si 7 (B7)",
        "Power corde 6",
        "Power corde 5",
        "Barré maj. corde 6",
        "Barré min. corde 6",
        "Barré maj. corde 5",
        "Barré min. corde 5"
       ],
       "parameter_mmax": 16,
       "parameter_initial_enable": 1,
       "parameter_initial": [
        0
       ]
      }
     }
    }
   },
   {
    "box": {
     "id": "p_chord",
     "maxclass": "newobj",
     "text": "prepend chord",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      880,
      50,
      86,
      22
     ]
    }
   },
   {
    "box": {
     "id": "c_chord",
     "maxclass": "comment",
     "text": "Accord",
     "numinlets": 1,
     "numoutlets": 0,
     "patching_rect": [
      880,
      0,
      60,
      18
     ],
     "presentation": 1,
     "presentation_rect": [
      606,
      82,
      56,
      18
     ]
    }
   },
   {
    "box": {
     "id": "b_dup",
     "maxclass": "message",
     "text": "Dupliquer mesure",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      880,
      120,
      100,
      22
     ],
     "presentation": 1,
     "presentation_rect": [
      764,
      106,
      110,
      18
     ]
    }
   },
   {
    "box": {
     "id": "t_b_dup",
     "maxclass": "newobj",
     "text": "t b",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "bang"
     ],
     "patching_rect": [
      880,
      150,
      30,
      22
     ]
    }
   },
   {
    "box": {
     "id": "m_dupbar",
     "maxclass": "message",
     "text": "dupbar",
     "numinlets": 2,
     "numoutlets": 1,
     "outlettype": [
      ""
     ],
     "patching_rect": [
      880,
      180,
      50,
      22
     ]
    }
   },
   {
    "box": {
     "id": "midiin",
     "maxclass": "newobj",
     "text": "midiin",
     "numinlets": 1,
     "numoutlets": 1,
     "outlettype": [
      "int"
     ],
     "patching_rect": [
      700,
      300,
      46,
      22
     ]
    }
   },
   {
    "box": {
     "id": "midiout",
     "maxclass": "newobj",
     "text": "midiout",
     "numinlets": 1,
     "numoutlets": 0,
     "outlettype": [],
     "patching_rect": [
      700,
      380,
      52,
      22
     ]
    }
   }
  ],
  "lines": [
   {
    "patchline": {
     "source": [
      "thisdev",
      0
     ],
     "destination": [
      "m_init",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "m_init",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "js",
      0
     ],
     "destination": [
      "view",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "view",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "fretpad",
      0
     ],
     "destination": [
      "view",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "view",
      1
     ],
     "destination": [
      "fretpad",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "js",
      1
     ],
     "destination": [
      "p_status",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_status",
      0
     ],
     "destination": [
      "status",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "tuning",
      0
     ],
     "destination": [
      "p_tuning",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_tuning",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "js",
      2
     ],
     "destination": [
      "tuning",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "capo",
      0
     ],
     "destination": [
      "p_capo",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_capo",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "bars",
      0
     ],
     "destination": [
      "p_bars",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_bars",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "viewbar",
      0
     ],
     "destination": [
      "p_viewbar",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_viewbar",
      0
     ],
     "destination": [
      "view",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "b_import",
      0
     ],
     "destination": [
      "t_b_import",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "t_b_import",
      0
     ],
     "destination": [
      "dlg_open",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "dlg_open",
      0
     ],
     "destination": [
      "p_load",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_load",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "b_export",
      0
     ],
     "destination": [
      "t_b_export",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "t_b_export",
      0
     ],
     "destination": [
      "dlg_save",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "dlg_save",
      0
     ],
     "destination": [
      "p_save",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_save",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "b_write",
      0
     ],
     "destination": [
      "t_b_write",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "t_b_write",
      0
     ],
     "destination": [
      "m_writeclip",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "m_writeclip",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "b_read",
      0
     ],
     "destination": [
      "t_b_read",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "t_b_read",
      0
     ],
     "destination": [
      "m_readclip",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "m_readclip",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "b_clear",
      0
     ],
     "destination": [
      "t_b_clear",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "t_b_clear",
      0
     ],
     "destination": [
      "m_clear",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "m_clear",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "technique",
      0
     ],
     "destination": [
      "p_tech",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_tech",
      0
     ],
     "destination": [
      "view",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "bendrange",
      0
     ],
     "destination": [
      "p_bendrange",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_bendrange",
      0
     ],
     "destination": [
      "js",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "view",
      2
     ],
     "destination": [
      "viewbar",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "chord",
      0
     ],
     "destination": [
      "p_chord",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "p_chord",
      0
     ],
     "destination": [
      "view",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "b_dup",
      0
     ],
     "destination": [
      "t_b_dup",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "t_b_dup",
      0
     ],
     "destination": [
      "m_dupbar",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "m_dupbar",
      0
     ],
     "destination": [
      "view",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "midiin",
      0
     ],
     "destination": [
      "midiout",
      0
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "midiin",
      0
     ],
     "destination": [
      "js",
      1
     ]
    }
   },
   {
    "patchline": {
     "source": [
      "js",
      3
     ],
     "destination": [
      "midiout",
      0
     ]
    }
   }
  ]
 }
}