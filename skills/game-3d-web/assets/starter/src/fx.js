// Switches for the 12 effects. Each uniform runs 0..1, so it can be toggled or faded while the game is running.
export const FX = [
  ['noise','Procedural noise'],['normal','Normal maps'],['rough','Roughness map'],['ao','Ambient occlusion'],
  ['sky','HDRI sky'],['shadow','Soft shadows'],['reflect','Planar reflection'],['sss','Subsurface scattering'],
  ['particles','Particles'],['volumetric','Volumetric light'],['blur','Motion blur'],['grade','Color grade'],
];
export const U = Object.fromEntries(FX.map(([k]) => [k, { value: 1 }]));
export const on = k => U[k].value > 0.001;
