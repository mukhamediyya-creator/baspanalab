// NAK developments and purchase offers, copied from nak.kz on 28.12.2026.
// Only what the project pages state is kept: prices are "from" prices per m², floors are left out where unsaid.
const IMG='https://s3.twcstorage.ru/37651e87-nak/';
const SITE='https://nak.kz';
const project=(name,slug,image,built,kind,price,address,completion,rooms,floors,programIds)=>({name,source:`${SITE}/projects/${slug}`,image:IMG+image,built,kind,price,address,completion,rooms,floors,programIds});

export const nakData={
 checkedAt:'2026-12-28',
 projects:[
  project('Dala Jusan','dala_jusan','CAM_4_1_8c0e4634ef.webp',false,'comfort-plus',535000,['Төле би көшесі, 10/1','ул. Толе би, 10/1','10/1 Tole Bi Street'],{quarter:1,year:2027},[1,2,3,4],9,['full-payment','bolip-toleu','sale-fest']),
  project('BAYAAN','Bayaan','P2_kopiya_80becaa12f.jpg',false,'business-plus',770000,['Т. Рысқұлов көшесі, 6Б','ул. Т. Рыскулова, 6Б','6B T. Ryskulov Street'],{quarter:2,year:2027},[1,2,3,4],9,['full-payment','bolip-toleu','sale-fest','children']),
  project('Shyraq','shyraq','sc_2_night_1_3d5f51a7c8.webp',false,'comfort',480000,['Ш. Қосшығұлұлы көшесі, 27/1','ул. Ш. Косшыгулулы, 27/1','27/1 Sh. Kosshygululy Street'],{quarter:2,year:2026},[2,3],null,['full-payment','bolip-toleu']),
  project('Ansau','ansau','noch_16ef9e4957.webp',true,'comfort',560000,['М. Тынышбайұлы көшесі, 10','ул. М. Тынышбайулы, 10','10 M. Tynyshbaiuly Street'],{quarter:4,year:2025},[1,2,3],null,['full-payment','bolip-toleu','sale-fest','children']),
  project('Arai Towers','arai-towers','0d6da6a7f2f38369848ff54bcd755ccab3f85e81_5f7c29d0a4.webp',true,'comfort-plus',700000,['Мәңгілік Ел даңғылы, 62','просп. Мангилик Ел, 62','62 Mangilik El Avenue'],{quarter:4,year:2025},[2,3,4],null,['full-payment','bolip-toleu','sale-fest','discount-9','children']),
  project('Dariya','dariya','sc_2_night_97ccf3798a.webp',true,'comfort-plus',570000,['Сығанақ көшесі, 12','ул. Сыганак, 12','12 Syganak Street'],{quarter:2,year:2026},[1,3,4],9,['full-payment','bolip-toleu']),
 ],
 // Facts are [kk, ru, en]. Offers whose stated end date had passed on checkedAt are not listed.
 programs:[
  {id:'bolip-toleu',name:'Bölip töleu',source:`${SITE}/projects/shyraq`,facts:[
   ['Бастапқы жарна 30%-дан басталады.','Қалған сома үй тапсырылғанға дейін ай сайын тең бөліктермен төленеді.','Дайын үйлердегі мерзім мен шартты NAK-тан нақтылаңыз.'],
   ['Первоначальный взнос от 30%.','Остаток делится на равные ежемесячные платежи до сдачи дома.','Срок и условия для уже сданных домов уточняйте у NAK.'],
   ['Down payment from 30%.','The rest is paid in equal monthly instalments until the building is handed over.','Ask NAK about the term and conditions for completed buildings.']]},
  {id:'full-payment',name:'100% төлем · NAK Club',source:`${SITE}/projects/dala_jusan`,facts:[
   ['Пәтер құнын толық төлегенде NAK Club жеңілдігі беріледі.','1-ші сатып алуда 3%.','2–3-ші сатып алуда 4%.','4–5-ші сатып алуда 5%.'],
   ['При оплате 100% стоимости действует скидка программы NAK Club.','1-я покупка: 3%.','2–3-я покупка: 4%.','4–5-я покупка: 5%.'],
   ['Paying the full price earns a NAK Club loyalty discount.','1st purchase: 3%.','2nd and 3rd purchase: 4%.','4th and 5th purchase: 5%.']]},
  {id:'sale-fest',name:'NAK SALE FEST',source:`${SITE}/sales/nak-sale-fest`,facts:[
   ['Dala Jusan: 100% төлемде 13%-ға дейін жеңілдік (10% және 3%).','BAYAAN: 100% төлемде 12%-ға дейін (10% және 2%).','Arai Towers, Ansau, Eco Park: 1 бөлме 6%, 2 бөлме 7%, 3 бөлме 8%, 4 бөлме 9%.','Акция 04.09.2026 жарияланған, аяқталу күні көрсетілмеген.'],
   ['Dala Jusan: до 13% при 100% оплате (10% и ещё 3%).','BAYAAN: до 12% при 100% оплате (10% и ещё 2%).','Arai Towers, Ansau, Eco Park: 1 комната 6%, 2 комнаты 7%, 3 комнаты 8%, 4 комнаты 9%.','Акция опубликована 04.09.2026, дата окончания не указана.'],
   ['Dala Jusan: up to 13% off with full payment (10% plus 3%).','BAYAAN: up to 12% off with full payment (10% plus 2%).','Arai Towers, Ansau, Eco Park: 6% for one room, 7% for two, 8% for three, 9% for four.','Published on 4 Sep 2026 with no end date.']]},
  {id:'discount-9',name:'Дайын үйлерге 9% жеңілдік',source:`${SITE}/sales/akcziya-uvelichennaya-skidka-9-na-kvartiry`,facts:[
   ['Arai Towers пен Eco Park кешендеріндегі дайын пәтерлерге 9% жеңілдік.','Пәтерлер алдын ала әрлеумен беріледі, акциядағы саны шектеулі.','Акция 12.04.2026 жарияланған, аяқталу күні көрсетілмеген.'],
   ['Скидка 9% на квартиры в готовых ЖК Arai Towers и Eco Park.','Квартиры передаются в предчистовой отделке, их количество по акции ограничено.','Акция опубликована 12.04.2026, дата окончания не указана.'],
   ['9% off completed flats in Arai Towers and Eco Park.','Flats come with a pre-finish fit-out and their number is limited.','Published on 12 Apr 2026 with no end date.']]},
  {id:'children',name:'Қанша бала – сонша пайда',source:`${SITE}/sales/ansha-bala-sonsha-pajda`,facts:[
   ['18 жасқа дейінгі балалары бар ата-аналарға: әр бала үшін қосымша жеңілдік, барлығы 10%-ға дейін.','Arai Towers, Eco Park, Ansau және BAYAAN кешендерінде.','Акция 12.04.2026 жарияланған, аяқталу күні көрсетілмеген.'],
   ['Родителям детей до 18 лет: дополнительная скидка за каждого ребёнка, всего до 10%.','В ЖК Arai Towers, Eco Park, Ansau и BAYAAN.','Акция опубликована 12.04.2026, дата окончания не указана.'],
   ['For parents of children under 18: an extra discount per child, up to 10% in total.','In Arai Towers, Eco Park, Ansau and BAYAAN.','Published on 12 Apr 2026 with no end date.']]},
 ],
};
