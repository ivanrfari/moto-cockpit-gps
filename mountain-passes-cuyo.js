// MotoCockpit Pro TFT v41.0 — Offline Mountain Passes & Cordillera Landmarks Pack
// Coverage: San Luis · Mendoza · Alta Montaña (RN7 / Villavicencio) · Valle de Uco · San Rafael · Chile CH-60 -> Concón
// Schema: { id, name, route, altM, lat, lng, country ('AR'|'CL'), kind, note }
window.CUYO_MOUNTAIN_PASSES = {
  meta: {
    name: "Hitos Cordillera · San Luis · Mendoza · San Rafael · Chile",
    version: "41.0",
    count: 38
  },
  items: [
    // --- SAN LUIS ---
    { id: "sl_vmerc", name: "Villa Mercedes", route: "RN7 / RN8", altM: 512, lat: -33.6757, lng: -65.4578, country: "AR", kind: "town", note: "Empalme RN7 hacia San Luis y RN8" },
    { id: "sl_cap", name: "San Luis Capital", route: "RN7 / RN147", altM: 709, lat: -33.2950, lng: -66.3356, country: "AR", kind: "town", note: "Servicios completos y estaciones" },
    { id: "sl_potrero", name: "Potrero de los Funes", route: "RP18", altM: 960, lat: -33.2194, lng: -66.2292, country: "AR", kind: "scenic", note: "Circuito serrano y dique" },
    { id: "sl_trapiche", name: "El Trapiche", route: "RP9", altM: 1050, lat: -33.1066, lng: -66.0631, country: "AR", kind: "scenic", note: "Camino serrano · Río Grande" },
    { id: "sl_merlo", name: "Merlo (San Luis)", route: "RP1 / RN148", altM: 840, lat: -32.3429, lng: -65.0139, country: "AR", kind: "town", note: "Base subida al Filo Serrano" },
    { id: "sl_filo", name: "Mirador del Filo Serrano", route: "RP5", altM: 2140, lat: -32.3533, lng: -64.9389, country: "AR", kind: "pass", note: "Ráfagas y frío en cumbre" },

    // --- MENDOZA · CIUDAD / RN7 / PRECORDILLERA ---
    { id: "mza_desag", name: "Desaguadero (Límite SL-MZA)", route: "RN7", altM: 475, lat: -33.4044, lng: -67.2336, country: "AR", kind: "security", note: "Control policial y fitosanitario" },
    { id: "mza_cap", name: "Ciudad de Mendoza", route: "RN7 / RN40", altM: 746, lat: -32.8895, lng: -68.8458, country: "AR", kind: "town", note: "Servicios completos antes de subir" },
    { id: "mza_potre", name: "Potrerillos", route: "RN7", altM: 1380, lat: -32.9508, lng: -69.1939, country: "AR", kind: "scenic", note: "Viento cruzado fuerte en el dique" },
    { id: "mza_uspallata", name: "Uspallata", route: "RN7 / RP52", altM: 1890, lat: -32.5936, lng: -69.3469, country: "AR", kind: "town", note: "Última nafta clave hacia Cristo Redentor" },
    { id: "mza_polvar", name: "Polvaredas", route: "RN7", altM: 2290, lat: -32.7850, lng: -69.6714, country: "AR", kind: "town", note: "Quebrada del río Mendoza · Gendarmería" },
    { id: "mza_punta", name: "Punta de Vacas", route: "RN7", altM: 2435, lat: -32.8511, lng: -69.7547, country: "AR", kind: "security", note: "Puesto Gendarmería · confluencia ríos" },
    { id: "mza_penitentes", name: "Los Penitentes", route: "RN7", altM: 2580, lat: -32.8361, lng: -69.8400, country: "AR", kind: "scenic", note: "Posible escarcha temprano por sombra" },
    { id: "mza_inca", name: "Puente del Inca", route: "RN7", altM: 2720, lat: -32.8264, lng: -69.9114, country: "AR", kind: "pass", note: "Gendarmería · cota alta para calibrar QNH" },
    { id: "mza_horcones", name: "Horcones (Aduana AR / Aconcagua)", route: "RN7", altM: 2950, lat: -32.8189, lng: -69.9469, country: "AR", kind: "customs", note: "Ingreso Parque Aconcagua y control aduanero" },
    { id: "mza_cuevas", name: "Las Cuevas", route: "RN7", altM: 3151, lat: -32.8117, lng: -70.0528, country: "AR", kind: "town", note: "Acceso al desvío a Cristo Redentor (ripio)" },
    { id: "mza_cristo", name: "Cristo Redentor de los Andes", route: "RN7 (ripio)", altM: 3832, lat: -32.8251, lng: -70.0706, country: "AR", kind: "pass", note: "Cumbre binacional · frío y viento extremo" },
    { id: "mza_tunel", name: "Túnel Internacional Cristo Redentor", route: "RN7 / CH-60", altM: 3185, lat: -32.8253, lng: -70.0747, country: "AR", kind: "customs", note: "Cruce subterráneo AR-CL · usar luces bajas" },

    // --- VILLAVICENCIO / PARAMILLOS ---
    { id: "mza_villav", name: "Hotel Villavicencio", route: "RP52", altM: 1740, lat: -32.5231, lng: -69.0175, country: "AR", kind: "scenic", note: "Inicio Caracoles de Villavicencio" },
    { id: "mza_param", name: "Cruz de Paramillos", route: "RP52 (ripio)", altM: 3000, lat: -32.4828, lng: -69.1419, country: "AR", kind: "pass", note: "Cumbre RP52 · horquillas y viento" },

    // --- VALLE DE UCO / SAN RAFAEL / SUR MENDOZA ---
    { id: "mza_tupung", name: "Tupungato", route: "RP89 / RP86", altM: 1090, lat: -33.3728, lng: -69.1497, country: "AR", kind: "town", note: "Corredor del Vino y Los Cerrillos" },
    { id: "mza_manzano", name: "Manzano Histórico", route: "RP94", altM: 1720, lat: -33.6006, lng: -69.3767, country: "AR", kind: "scenic", note: "Puesto Gendarmería · pie de cordillera" },
    { id: "mza_pareditas", name: "Pareditas", route: "RN40 / RN143", altM: 940, lat: -33.9417, lng: -69.0700, country: "AR", kind: "town", note: "Bifurcación RN40 sur y RN143 San Rafael" },
    { id: "sr_city", name: "San Rafael", route: "RN143 / RN146", altM: 690, lat: -34.6177, lng: -68.3301, country: "AR", kind: "town", note: "Base sur · estaciones y talleres" },
    { id: "sr_reyunos", name: "Embalse Los Reyunos", route: "RP150", altM: 980, lat: -34.5964, lng: -68.6458, country: "AR", kind: "scenic", note: "Curvas de montaña y mirador de presa" },
    { id: "sr_terneros", name: "Cuesta de los Terneros", route: "RN144", altM: 1120, lat: -34.7250, lng: -68.5872, country: "AR", kind: "pass", note: "Curvas cerradas y bajada pronunciada" },
    { id: "sr_vallegrande", name: "Embalse Valle Grande", route: "RP173", altM: 860, lat: -34.8286, lng: -68.5150, country: "AR", kind: "scenic", note: "Puerta este del Cañón del Atuel" },
    { id: "sr_atuel", name: "Cañón del Atuel", route: "RP173 (ripio)", altM: 1080, lat: -34.8920, lng: -68.6285, country: "AR", kind: "scenic", note: "Ripio consolidado · precaución curvas" },
    { id: "sr_nihuil", name: "El Nihuil", route: "RP173 / RP180", altM: 1260, lat: -35.0314, lng: -68.6758, country: "AR", kind: "town", note: "Extremo sur del Cañón del Atuel" },
    { id: "sr_pehuenche", name: "Paso Pehuenche (Hito AR-CL)", route: "RN145", altM: 2553, lat: -35.9742, lng: -70.3983, country: "AR", kind: "pass", note: "Paso cordillerano sur · revisar estado" },

    // --- CHILE · CH-60 / CARACOLES / ACONCAGUA / CONCÓN ---
    { id: "cl_libertadores", name: "Complejo Los Libertadores (Aduana CL)", route: "CH-60", altM: 2920, lat: -32.8458, lng: -70.1194, country: "CL", kind: "customs", note: "Aduana Chile · control SAG y migraciones" },
    { id: "cl_caracoles_top", name: "Inicio Cuesta Caracoles", route: "CH-60", altM: 2800, lat: -32.8528, lng: -70.1256, country: "CL", kind: "caracoles", note: "29 horquillas · bajar en cambio corto" },
    { id: "cl_caracoles_bot", name: "Fin Cuesta Caracoles (Portillo Bajo)", route: "CH-60", altM: 2200, lat: -32.8502, lng: -70.1561, country: "CL", kind: "caracoles", note: "Tramo de horquillas y camiones lentos" },
    { id: "cl_guardia", name: "Guardia Vieja (Carabineros)", route: "CH-60", altM: 1620, lat: -32.9044, lng: -70.2736, country: "CL", kind: "security", note: "Retén Carabineros · control de montaña" },
    { id: "cl_losandes", name: "Los Andes", route: "CH-60 / CH-57", altM: 819, lat: -32.8337, lng: -70.5983, country: "CL", kind: "town", note: "Copec/Shell · talleres y servicios" },
    { id: "cl_sanfelipe", name: "San Felipe", route: "CH-60", altM: 654, lat: -32.7495, lng: -70.7254, country: "CL", kind: "town", note: "Valle del Aconcagua · servicios" },
    { id: "cl_quillota", name: "Quillota", route: "CH-60", altM: 128, lat: -32.8834, lng: -71.2489, country: "CL", kind: "town", note: "Acceso hacia Concón y costa" },
    { id: "cl_concon", name: "Concón", route: "F-30-E / CH-60", altM: 25, lat: -32.9248, lng: -71.5197, country: "CL", kind: "town", note: "Costa Pacífico · fin corredor cordillerano" }
  ]
};
