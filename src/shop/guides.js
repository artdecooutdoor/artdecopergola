export const topics=['measure-a-pergola','louvered-vs-retractable','pergola-delivery','pergola-permits'];
export function guides(lang){
 const us=lang==='en-us',fr=lang==='fr-ca';
 const region=us?'the United States':'Canada';
 const code=us?'ZIP code':'postal code';
 const english=[
 ['How to measure a pergola','Measure a patio for a custom pergola in '+region+'. Map the four posts, check headroom and convert feet and inches before requesting a drawing.',
 ['Start with the footprint','Stand outside the planned roof facing its front edge. Mark A at the front left and B at the front right. Mark C behind A and D behind B. Record the outside width from left to right and the projection from front to back. Keep the roof outline separate from the post centers.'],
 ['Check the corners','Compare the two diagonals, A to D and B to C. If they differ, sketch both measurements for review. Mark doors that swing outward, steps, gutters and any overhang. Leave room to open the door with the screen down.'],
 ['Measure the clear height','Use a common level reference. Measure vertically at each corner from the finished support surface to the intended underside of the beam. A lower corner needs a taller post. Enter all four heights for uneven surfaces. The top of the roof and the moving blades need additional space.'],
 ['A 13 × 13 ft example','A 13 ft side is 3,962.4 mm. The footprint is 169 sq ft, about 15.70 m². For 8 ft 6 in of clearance, enter 8.5 ft or 2.5908 m. Check the drawing for actual cut lengths, mounting plates and overall height before approving it.']],
 ['Louvered or retractable pergola?','Compare motorized aluminum louvers and retractable fabric roofs for a patio in '+region+'. Choose how much light, shade and open sky you want.',
 ['For adjustable shade','Choose aluminum louvers if you want to change the angle of the sunlight while the roof stays in place. Try the opening slider in the 3D preview. Even at the widest angle, the blade edges remain visible.'],
 ['For a view of the sky','A fabric roof folds toward one end. Check where the folded fabric will sit in relation to windows and patio doors. Ask for the actual covered depth when open and the height difference between the front and back beams.'],
 ['Compare the same footprint','Configure both roofs at identical dimensions. Try front ZIP shading for low afternoon sun or side glass for a more enclosed dining area. Check each opening against doors and walkways. The price of the fabric roof and accessories needs a separate quote.'],
 ['What to verify locally','Ask for the project drawing and site-specific wind and snow design information for your '+code+'. The preview cannot establish structural suitability. Confirm local requirements with your installer before committing.']],
 ['Planning a pergola delivery','Plan delivery of a custom pergola kit from Türkiye to '+region+'. Check freight, customs, long crates and unloading before accepting a quote.',
 ['What to send with your request','Provide the '+code+', city, property type and unloading options. Note narrow lanes, gates, overhead obstacles and limits on truck access. A delivery address on a major road can still require a separate unloading plan.'],
 ['Get a complete quote','Ask for the kit, options, crating, pickup, ocean freight, destination charges, customs brokerage, duties, taxes, final delivery and unloading as separate amounts in '+(us?'USD':'CAD')+'. Confirm the importer and any amount payable on arrival. A kit estimate alone does not cover every delivery cost.'],
 ['Check the longest crate','Request the packed length, width and height of each crate, its gross weight and whether it can be stacked. Compare the longest package with the route from the truck to the storage area. Confirm who will arrange suitable equipment.'],
 ['Before the truck arrives','Verify the carrier appointment and receiving contact. Keep the packing list and order reference handy. Photograph the packaging on arrival and record visible damage with the carrier. Confirm installation dates after checking all parts.']]
 ];
 const french=[
 ['Comment mesurer une pergola','Mesurez votre terrasse au Canada, repérez les quatre poteaux et vérifiez la hauteur libre avant de demander un plan de pergola sur mesure.',
 ['Délimitez la terrasse','Face à la pergola, placez A devant à gauche et B devant à droite. Placez C derrière A et D derrière B. Relevez la largeur extérieure et la profondeur. Distinguez les bords du toit des axes des poteaux.'],
 ['Vérifiez les angles','Comparez les diagonales AD et BC. Si elles diffèrent, indiquez les deux mesures sur votre croquis. Repérez les marches, les gouttières et le débattement des portes lorsque le store est baissé.'],
 ['Relevez les hauteurs libres','Utilisez un repère de niveau commun. À chaque angle, mesurez du sol fini à la sous-face prévue de la poutre. Si le sol est irrégulier, saisissez quatre hauteurs. Prévoyez aussi le dégagement du toit et des lames.'],
 ['Exemple de 13 × 13 pi','Un côté de 13 pi mesure 3 962,4 mm. La surface est de 169 pi², soit environ 15,70 m². Pour 8 pi 6 po de hauteur libre, indiquez 8,5 pi ou 2,5908 m. Vérifiez les coupes, les platines et la hauteur totale sur le plan.']],
 ['Pergola à lames ou à toile?','Comparez les lames orientables et la toile rétractable pour votre terrasse au Canada selon la lumière, la vue et les accessoires souhaités.',
 ['Pour moduler la lumière','Les lames en aluminium pivotent sans quitter le cadre. Faites varier leur angle dans la vue 3D. Même ouvertes, elles restent visibles.'],
 ['Pour dégager la vue','La toile se replie à une extrémité. Repérez le paquet de toile par rapport aux fenêtres et demandez la profondeur dégagée ainsi que la différence de hauteur entre les poutres.'],
 ['Comparez à dimensions égales','Essayez les deux toits aux mêmes dimensions. Vérifiez le passage devant un store ZIP et les vitrages latéraux. La toile et les accessoires font l’objet d’un devis distinct.'],
 ['À vérifier sur place','Demandez le plan et les données de calcul pour le vent et la neige selon votre code postal. La vue 3D ne valide pas la structure. Consultez votre installateur pour les exigences locales.']],
 ['Livraison d’une pergola au Canada','Préparez la livraison depuis la Turquie. Vérifiez le transport, le dédouanement et le déchargement des caisses avant de valider le devis.',
 ['Décrivez les accès','Indiquez le code postal, la ville, le type de propriété et les moyens de déchargement. Signalez les rues étroites, les portails et les obstacles en hauteur.'],
 ['Demandez un devis détaillé','En dollars canadiens, distinguez la pergola, les options, les caisses, la collecte, le fret maritime, les frais à destination, le courtage, les droits, les taxes, la livraison et le déchargement. Confirmez qui importe et ce qui reste à payer sur place.'],
 ['Vérifiez la plus longue caisse','Demandez les dimensions, le poids brut et la possibilité de superposer les caisses. Vérifiez le trajet entre le camion et le lieu de stockage et convenez du matériel nécessaire.'],
 ['À la réception','Confirmez le rendez-vous et préparez la liste de colisage. Photographiez les emballages à la réception et signalez les dégâts visibles au transporteur. Vérifiez les pièces avant de fixer la date du montage.']]
 ];
 english.push([
  us?'US pergola permit checklist by city':'Pergola permit checklist for Toronto and Montréal',
  us?'Compare pergola planning steps in New York City, Miami-Dade, Los Angeles, Dallas, Washington, DC and Seattle. Prepare your site plan before ordering.':'Planning a pergola in Toronto or Montréal? Bring dimensions, roof details and a site plan to your city or borough before confirming production.',
  ['Sketch a 13 × 13 ft example','A 13 × 13 ft frame covers 169 sq ft (about 15.7 m²). Draw the outer roof edges and post centres separately. Add the distance from each edge to the house and lot lines. Mark the highest point and the clear height below the beam.'],
  ...(us?[
   ['New York City','For an existing deck or porch, mark the planned posts on a copy of its approved plan. NYC requires permits for deck or porch alterations. Ask the Department of Buildings whether your proposed connections alter the deck and what review the roof needs.','https://portal.311.nyc.gov/article/?kanumber=KA-02102','NYC deck and porch permits'],
   ['Miami-Dade','Confirm who reviews your address before using county forms. The county describes an attached patio cover with a solid roof. Explain whether your louvers rotate or the canopy retracts, and ask which wind design documents and product approvals the reviewer needs.','tel:+17863152000','Miami-Dade Permitting Center · 786-315-2000'],
   ['Los Angeles','For a City of Los Angeles project, ask Building and Safety whether a standard patio cover plan applies to your motorized model. Have the span, post spacing and wall connection details ready for a possible custom plan review. Call 311 locally or use the number below from outside the city.','tel:+12134733231','Los Angeles city information · 213-473-3231'],
   ['Dallas','Draw the proposed roof outline and mark the front yard and property lines. Dallas lists a limited patio cover exemption for certain homes. Ask whether a movable roof fits that category and check the electrical work separately before relying on the footprint alone.','https://dallascityhall.com/departments/sustainabledevelopment/buildinginspection/pages/building_inspection_faqs.aspx','Dallas building inspection FAQ'],
   ['Washington, DC','For a residential project, start with the Department of Buildings Permit Wizard. Describe a motorized roof, any wall connection and the power supply. Ask whether the structure and electrical work need separate reviews.','https://dob.dc.gov/page/dob-permit-wizard-0','DC residential permit wizard'],
   ['Seattle','Putting posts on a raised deck? Record the deck height and bring its existing plans. Ask SDCI how the roof affects the review, including setbacks and any environmentally critical area on the parcel. Verify the pergola separately from the deck.','https://seattle.gov/construction-and-inspections/permits/common-projects/decks','Seattle deck planning guide']
  ]:[
   ['Toronto','Show Toronto Building whether the frame stands independently or connects to the house. Describe the roof both open and closed. Ask which permit category applies and how to check the zoning rules for this lot.','https://www.toronto.ca/services-payments/building-construction/building-permit/before-you-apply-for-a-building-permit/when-do-i-need-a-building-permit/','Toronto building permit guide'],
   ['Montréal','Call 311 in Montréal and ask for your borough’s permit counter. Mark existing sheds and garden structures on the plan and ask how they count toward site coverage. Mention any future glass panels when confirming the classification.','tel:+15148720311','From outside Montréal · 514-872-0311']
  ]),
  ['Before releasing the order','Confirm the rules for your address with your local authority. Have a local professional check the proposed supports, anchors, drainage and wind and snow loads against the project drawings. A 3D preview does not establish permit approval.']
 ]);
 french.push(['Permis de pergola à Montréal et à Toronto','Préparez votre plan, les dimensions du toit et vos questions pour la Ville ou votre arrondissement avant de commander une pergola.',
  ['Dessinez une pergola de 13 × 13 pi','Ce cadre couvre 169 pi², soit environ 15,7 m². Dessinez le contour du toit et les axes des poteaux. Notez les distances par rapport à la maison et aux limites du terrain, la hauteur totale et le passage libre sous la poutre.'],
  ['Montréal','À Montréal, composez le 311 et demandez le comptoir des permis de votre arrondissement. Indiquez les remises et les autres dépendances sur le plan. Demandez comment calculer le taux d’implantation et précisez si vous prévoyez des parois vitrées.','tel:+15148720311','De l’extérieur de Montréal · 514-872-0311'],
  ['Toronto','Indiquez si la structure est autoportante ou fixée à la maison. Montrez le toit ouvert et fermé. Demandez à Toronto Building quelle catégorie de permis s’applique et comment vérifier le zonage du terrain.',english.at(-1)[3][2],'Guide de Toronto (en anglais)'],
  ['Avant la mise en production','Confirmez les exigences pour votre adresse auprès de la municipalité. Faites vérifier les appuis, les ancrages, le drainage et les charges de vent et de neige par un professionnel local. La vue 3D ne vaut pas autorisation.']
 ]);
 return (fr?french:english).map(([title,description,...sections],i)=>({title,description,sections,path:'/'+lang+'/guides/'+topics[i]+'/'}))
}
