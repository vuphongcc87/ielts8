/* Nội dung đề luyện cho app IELTS 8.0.
   Tất cả đề do PA tự soạn (không chép sách Cambridge), số liệu biểu đồ là số giả để luyện.
   Thêm đề: chép 1 mục có sẵn, đổi id cho khác rồi sửa nội dung. */

const BAND_L = [[39,9],[37,8.5],[35,8],[32,7.5],[30,7],[26,6.5],[23,6],[18,5.5],[16,5],[13,4.5],[10,4],[8,3.5],[6,3],[4,2.5],[2,2],[1,1],[0,0]];
const BAND_R = [[39,9],[37,8.5],[35,8],[33,7.5],[30,7],[27,6.5],[23,6],[19,5.5],[15,5],[13,4.5],[10,4],[8,3.5],[6,3],[4,2.5],[2,2],[1,1],[0,0]];

const KINDS = {
  L: ["Điền form / ghi chú", "Chính tả tên, chữ", "Số, ngày, giờ, giá", "Người nói đổi ý", "Thiếu s số nhiều", "Quá số chữ cho phép", "Trắc nghiệm", "Bản đồ / sơ đồ", "Nối (matching)", "Hoàn thành câu", "Lạc mất chỗ đang nghe"],
  R: ["True / False / Not Given", "Yes / No / Not Given", "Matching headings", "Thông tin ở đoạn nào", "Matching features", "Nối vế câu", "Hoàn thành câu", "Tóm tắt (summary)", "Trắc nghiệm", "Trả lời ngắn", "Điền sơ đồ", "Hết giờ / làm ẩu"],
  W: ["Task 1: thiếu overview", "Task 1: sai số liệu", "Task 1: so sánh yếu", "Task 2: lạc đề / thiếu ý", "Task 2: ý chưa sâu", "Bố cục, chia đoạn", "Từ nối gượng", "Collocation, chọn từ", "Văn phong (quá nói, quá sến)", "Mạo từ a / an / the", "Câu phức sai", "Dấu câu", "Thiếu chữ", "Hết giờ"],
  S: ["Ngập ngừng, ngắt quãng", "Part 2 hết ý trước 2 phút", "Part 3 trả lời cạn", "Từ vựng lặp", "Thành ngữ gượng", "Sai ngữ pháp", "Nuốt âm cuối", "Trọng âm, ngữ điệu", "Nói quá nhanh"]
};

const SKILL_NAME = { L: "Nghe", R: "Đọc", W: "Viết", S: "Nói" };

/* ---------- WRITING TASK 1 (Academic) ---------- */
const T1_TAIL = "Summarise the information by selecting and reporting the main features, and make comparisons where relevant. Write at least 150 words.";

const TASK1 = [
  {
    id: "t1-1", kind: "Line graph",
    title: "Online learning hours by age group",
    text: "The graph below shows the average number of hours per week that people in three age groups in one country spent on online learning between 2014 and 2024.",
    chart: { type: "line", unit: "hours per week", x: ["2014","2016","2018","2020","2022","2024"],
      series: [
        { name: "Aged 18 to 29", values: [2.1, 2.8, 3.5, 7.9, 6.2, 6.8] },
        { name: "Aged 30 to 49", values: [0.9, 1.2, 1.6, 5.4, 4.1, 4.6] },
        { name: "Aged 50 and over", values: [0.3, 0.4, 0.6, 2.7, 2.9, 3.4] }
      ] }
  },
  {
    id: "t1-2", kind: "Bar chart",
    title: "Electricity sources 2005, 2015, 2025",
    text: "The chart below shows the percentage of electricity generated from four sources in one country in 2005, 2015 and 2025.",
    chart: { type: "bar", unit: "% of total electricity", x: ["Coal","Natural gas","Hydro","Solar and wind"],
      series: [
        { name: "2005", values: [52, 28, 17, 3] },
        { name: "2015", values: [41, 33, 18, 8] },
        { name: "2025", values: [24, 30, 16, 30] }
      ] }
  },
  {
    id: "t1-3", kind: "Pie charts",
    title: "Household spending 1995 and 2025",
    text: "The pie charts below show how the average household in one country spent its budget in 1995 and 2025.",
    chart: { type: "pie", unit: "% of household budget",
      labels: ["Food","Housing","Transport","Education","Healthcare","Other"],
      pies: [
        { name: "1995", values: [38, 22, 12, 8, 6, 14] },
        { name: "2025", values: [24, 31, 14, 11, 9, 11] }
      ] }
  },
  {
    id: "t1-4", kind: "Table",
    title: "International visitors to five cities",
    text: "The table below shows the number of international visitors (in millions) to five cities in 2010, 2017 and 2024.",
    chart: { type: "table", unit: "millions of visitors",
      head: ["City","2010","2017","2024"],
      rows: [
        ["Northgate", 8.2, 11.5, 14.9],
        ["Lindenfield", 5.6, 5.9, 5.2],
        ["Marisport", 3.1, 6.8, 9.4],
        ["Calderon", 7.4, 7.1, 8.0],
        ["Westbrook", 1.9, 2.6, 6.3]
      ] }
  },
  {
    id: "t1-5", kind: "Process",
    title: "Recycling glass bottles",
    text: "The diagram below shows how used glass bottles are recycled into new bottles.",
    chart: { type: "process", cycle: true, steps: [
      "Used bottles are put into recycling banks",
      "Bottles are collected and taken by lorry to a recycling plant",
      "Glass is sorted by colour (clear, green, brown)",
      "Bottles are washed to remove labels and dirt",
      "Glass is crushed into small pieces called cullet",
      "Cullet is mixed with sand and soda ash and melted in a furnace at 1,500°C",
      "Molten glass is shaped in moulds into new bottles",
      "New bottles are filled at factories and sent to shops"
    ] }
  },
  {
    id: "t1-6", kind: "Maps",
    title: "Ashford Bay: 2000 and today",
    text: "The maps below show the coastal village of Ashford Bay in 2000 and today.",
    chart: { type: "map", maps: [
      { name: "2000", svg: `<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system,Segoe UI,Arial" font-size="10">
<rect width="300" height="220" fill="#f8fafc" stroke="#94a3b8"/>
<rect x="0" y="178" width="300" height="42" fill="#93c5fd"/><text x="200" y="206" fill="#1e3a8a" font-weight="700" text-anchor="middle">SEA</text>
<rect x="0" y="166" width="300" height="12" fill="#fde68a"/><text x="262" y="175" fill="#78350f" font-size="9">Beach</text>
<rect x="140" y="0" width="12" height="166" fill="#9ca3af"/><text transform="translate(149 80) rotate(-90)" fill="#111827" font-size="9" text-anchor="middle">Main Road</text>
<rect x="15" y="20" width="60" height="40" fill="#fca5a5" stroke="#991b1b"/><text x="45" y="44" fill="#111827" text-anchor="middle">School</text>
<rect x="160" y="60" width="30" height="50" fill="#fcd34d" stroke="#92400e"/><text x="175" y="88" fill="#111827" text-anchor="middle" font-size="9">Shops</text>
<rect x="200" y="8" width="92" height="78" fill="#166534"/><text x="246" y="50" fill="#ffffff" text-anchor="middle">Forest</text>
<rect x="200" y="95" width="92" height="65" fill="#bbf7d0" stroke="#15803d"/><text x="246" y="131" fill="#14532d" text-anchor="middle">Farmland</text>
<rect x="96" y="128" width="38" height="32" fill="#e5e7eb" stroke="#6b7280"/><text x="115" y="141" fill="#111827" text-anchor="middle" font-size="8">Car</text><text x="115" y="152" fill="#111827" text-anchor="middle" font-size="8">park</text>
<rect x="12" y="150" width="70" height="42" fill="#cbd5e1" stroke="#475569"/><text x="47" y="168" fill="#111827" text-anchor="middle" font-size="9">Fishing</text><text x="47" y="180" fill="#111827" text-anchor="middle" font-size="9">harbour</text>
<text x="100" y="18" fill="#111827" font-weight="700">N ↑</text>
</svg>` },
      { name: "Today", svg: `<svg viewBox="0 0 300 220" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system,Segoe UI,Arial" font-size="10">
<rect width="300" height="220" fill="#f8fafc" stroke="#94a3b8"/>
<rect x="0" y="178" width="300" height="42" fill="#93c5fd"/><text x="200" y="206" fill="#1e3a8a" font-weight="700" text-anchor="middle">SEA</text>
<rect x="0" y="166" width="300" height="12" fill="#fde68a"/><text x="262" y="175" fill="#78350f" font-size="9">Beach</text>
<rect x="140" y="0" width="12" height="166" fill="#9ca3af"/><text transform="translate(149 80) rotate(-90)" fill="#111827" font-size="9" text-anchor="middle">Main Road</text>
<rect x="88" y="0" width="8" height="150" fill="#9ca3af"/><text transform="translate(94 60) rotate(-90)" fill="#111827" font-size="7" text-anchor="middle">New road</text>
<rect x="15" y="20" width="60" height="62" fill="#fca5a5" stroke="#991b1b"/><text x="45" y="48" fill="#111827" text-anchor="middle">School</text><text x="45" y="60" fill="#111827" text-anchor="middle" font-size="8">(extended)</text>
<rect x="102" y="45" width="32" height="60" fill="#fcd34d" stroke="#92400e"/><text x="118" y="78" fill="#111827" text-anchor="middle" font-size="9">Shops</text>
<rect x="160" y="40" width="30" height="90" fill="#fcd34d" stroke="#92400e"/><text x="175" y="88" fill="#111827" text-anchor="middle" font-size="9">Shops</text>
<rect x="200" y="8" width="92" height="36" fill="#166534"/><text x="246" y="30" fill="#ffffff" text-anchor="middle">Forest</text>
<rect x="208" y="52" width="76" height="34" fill="#c4b5fd" stroke="#5b21b6"/><text x="246" y="73" fill="#111827" text-anchor="middle">Hotel</text>
<rect x="200" y="95" width="92" height="65" fill="#fdba74" stroke="#9a3412"/><text x="246" y="126" fill="#111827" text-anchor="middle" font-size="9">Housing</text><text x="246" y="138" fill="#111827" text-anchor="middle" font-size="9">estate</text>
<rect x="100" y="128" width="34" height="32" fill="#86efac" stroke="#15803d"/><text x="117" y="147" fill="#14532d" text-anchor="middle" font-size="9">Park</text>
<rect x="12" y="150" width="70" height="42" fill="#a5b4fc" stroke="#3730a3"/><text x="47" y="174" fill="#111827" text-anchor="middle" font-size="9">Marina</text>
<rect x="56" y="126" width="26" height="20" fill="#fcd34d" stroke="#92400e"/><text x="69" y="139" fill="#111827" text-anchor="middle" font-size="8">Café</text>
<text x="100" y="18" fill="#111827" font-weight="700">N ↑</text>
</svg>` }
    ],
    facts: "2000: school in the north-west; one main road running north to south through the centre; a small block of shops on the east side of the main road; a forest in the north-east; farmland in the south-east; a car park near the beach, west of the main road; a fishing harbour on the coast in the south-west; a beach along the whole coast.\nToday: the school has been extended southwards; a new road runs north to south between the school and the main road, leading to the marina; shops now line both sides of the main road and the eastern block is larger; the southern part of the forest has been cleared and a hotel built there; the farmland has been replaced by a housing estate; the car park has become a park; the fishing harbour has been converted into a marina with a café next to it; the beach and the main road are unchanged." }
  },
  {
    id: "t1-7", kind: "Bar chart",
    title: "College enrolments by gender",
    text: "The chart below shows the number of male and female students enrolled in four types of courses at a college in 2025.",
    chart: { type: "bar", unit: "number of students", x: ["Business","Engineering","Nursing","Computing"],
      series: [
        { name: "Male", values: [420, 610, 90, 530] },
        { name: "Female", values: [510, 180, 460, 240] }
      ] }
  },
  {
    id: "t1-8", kind: "Line graph",
    title: "How commuters travel, 1990 to 2020",
    text: "The graph below shows the proportion of commuters using four modes of transport in one city from 1990 to 2020.",
    chart: { type: "line", unit: "% of commuters", x: ["1990","1995","2000","2005","2010","2015","2020"],
      series: [
        { name: "Car", values: [55, 58, 60, 57, 52, 46, 41] },
        { name: "Bus", values: [25, 22, 18, 17, 16, 15, 13] },
        { name: "Train", values: [12, 12, 13, 15, 18, 21, 24] },
        { name: "Bicycle", values: [8, 8, 9, 11, 14, 18, 22] }
      ] }
  }
];

/* ---------- WRITING TASK 2 ---------- */
const T2_TAIL = "Give reasons for your answer and include any relevant examples from your own knowledge or experience. Write at least 250 words.";

const TASK2 = [
  { id: "t2-1", kind: "Opinion", text: "Some people believe that university education should be free for every student, regardless of their family's income. To what extent do you agree or disagree?" },
  { id: "t2-2", kind: "Opinion", text: "Working from home will soon replace office work for most people. To what extent do you agree or disagree?" },
  { id: "t2-3", kind: "Opinion", text: "Governments should spend more money on public transport than on building new roads. To what extent do you agree or disagree?" },
  { id: "t2-4", kind: "Opinion", text: "All advertising aimed at children under the age of twelve should be banned. To what extent do you agree or disagree?" },
  { id: "t2-5", kind: "Opinion", text: "Artificial intelligence will do more harm than good to the job market over the next twenty years. To what extent do you agree or disagree?" },
  { id: "t2-6", kind: "Discuss both views", text: "Some people think that museums and art galleries should be free to enter, while others believe that visitors should pay. Discuss both views and give your own opinion." },
  { id: "t2-7", kind: "Discuss both views", text: "Some people say that the best way to reduce crime is to give longer prison sentences. Others believe there are better ways of reducing crime. Discuss both views and give your own opinion." },
  { id: "t2-8", kind: "Discuss both views", text: "Some people believe that children should be taught to compete, while others think they should be taught to cooperate. Discuss both views and give your own opinion." },
  { id: "t2-9", kind: "Discuss both views", text: "Some people think that international tourism mainly benefits a country's economy, while others believe it damages local culture and the environment. Discuss both views and give your own opinion." },
  { id: "t2-10", kind: "Advantages / disadvantages", text: "More and more people are choosing to live alone. Do the advantages of this trend outweigh the disadvantages?" },
  { id: "t2-11", kind: "Advantages / disadvantages", text: "Many companies now use AI chatbots instead of human staff to deal with customer enquiries. Do the advantages of this outweigh the disadvantages?" },
  { id: "t2-12", kind: "Advantages / disadvantages", text: "In many countries, people are getting married and having children later in life than in the past. What are the advantages and disadvantages of this?" },
  { id: "t2-13", kind: "Problem / solution", text: "In many large cities, housing has become unaffordable for young people. What are the causes of this problem, and what measures could be taken to solve it?" },
  { id: "t2-14", kind: "Problem / solution", text: "The physical fitness of young people is declining in many countries. Why is this happening, and what can be done to improve the situation?" },
  { id: "t2-15", kind: "Problem / solution", text: "The amount of plastic waste in the oceans is increasing. What problems does this cause, and what solutions can you suggest?" },
  { id: "t2-16", kind: "Two-part question", text: "Many people now get their news from social media rather than from newspapers or television. Why is this happening? Is it a positive or negative development?" },
  { id: "t2-17", kind: "Two-part question", text: "Some couples spend a very large amount of money on their wedding. Why do they do this? Do you think it is a good use of money?" },
  { id: "t2-18", kind: "Two-part question", text: "Nowadays many people choose to work for themselves rather than for a company. Why is this? What are the risks of being self-employed?" },
  { id: "t2-19", kind: "Positive / negative", text: "In some countries, an increasing number of people are continuing to work after the official retirement age. Is this a positive or negative development?" },
  { id: "t2-20", kind: "Positive / negative", text: "Online shopping is gradually replacing traditional high-street shops. Is this a positive or negative development?" }
];

/* ---------- SPEAKING ---------- */
const PART1 = [
  { topic: "Work or studies", q: ["Do you work or are you a student at the moment?", "What do you enjoy most about your work?", "Is there anything you would like to change about your job?", "Do you think you will stay in the same field in the future?"] },
  { topic: "Hometown", q: ["Where is your hometown?", "What is your hometown best known for?", "How has it changed since you were a child?", "Would you like to live there in the future?"] },
  { topic: "Home", q: ["Do you live in a house or an apartment?", "Which room do you spend the most time in?", "If you could change one thing about your home, what would it be?", "Do you prefer living alone or with other people?"] },
  { topic: "Reading", q: ["Do you read much in your free time?", "What kind of things do you like reading?", "Do you prefer printed books or reading on a screen?", "Did you read a lot when you were a child?"] },
  { topic: "Music", q: ["What kind of music do you listen to?", "When do you usually listen to music?", "Have you ever learned to play a musical instrument?", "Has your taste in music changed over the years?"] },
  { topic: "Weather", q: ["What is the weather usually like where you live?", "What kind of weather do you like best?", "Does the weather ever affect your mood?", "Have you ever experienced extreme weather?"] },
  { topic: "Weekends", q: ["What do you usually do at weekends?", "Do you prefer busy weekends or relaxing ones?", "What did you do last weekend?", "Are your weekends different now from when you were younger?"] },
  { topic: "Technology", q: ["Which piece of technology do you use most every day?", "Do you think you spend too much time on your phone?", "Is there any technology you find difficult to use?", "How has technology changed the way you work?"] },
  { topic: "Cooking", q: ["Do you enjoy cooking?", "Who does most of the cooking in your family?", "What dish are you best at making?", "Do you prefer eating at home or eating out?"] },
  { topic: "Travel", q: ["Do you like travelling?", "Where did you go on your last trip?", "Do you prefer travelling alone or with other people?", "Is there anywhere you would really like to visit?"] },
  { topic: "Sleep", q: ["How many hours do you usually sleep?", "Do you ever have a nap during the day?", "What helps you sleep well?", "Do you think people today get enough sleep?"] },
  { topic: "Shopping", q: ["Do you enjoy shopping?", "Do you prefer shopping online or in shops?", "What was the last thing you bought?", "Have you ever regretted buying something?"] },
  { topic: "Living abroad", q: ["Have you ever lived in another country?", "What surprised you most when you first arrived there?", "What did you miss most about home?", "Would you recommend studying abroad to other people?"] }
];

const PART2 = [
  { id: "p2-1", card: "Describe a skill you learned as an adult.", bullets: ["what the skill is", "how and when you learned it", "how difficult it was to learn"], explain: "and explain how this skill has been useful to you.",
    p3: ["Is it harder for adults or for children to learn new skills? Why?", "Which skills do you think will be most important in the next twenty years?", "Should employers pay for their staff to learn new skills?", "Can online courses fully replace learning in person?"] },
  { id: "p2-2", card: "Describe a time when you had to make a difficult decision.", bullets: ["what the decision was", "when it happened", "what choices you had"], explain: "and explain why the decision was difficult.",
    p3: ["Why do some people find it hard to make decisions?", "Should young people make important decisions on their own or with their parents' help?", "Do people today have too many choices?", "How do large companies make important decisions?"] },
  { id: "p2-3", card: "Describe a city you have visited that you would like to go back to.", bullets: ["where it is", "when you went there", "what you did there"], explain: "and explain why you would like to go back.",
    p3: ["What makes a city a good place to live?", "How have cities in your country changed in recent years?", "Should governments limit the number of tourists in popular cities?", "Do you think more people will live in cities in the future?"] },
  { id: "p2-4", card: "Describe a person who has had an important influence on your studies or career.", bullets: ["who this person is", "how you know them", "what they did"], explain: "and explain how they influenced you.",
    p3: ["What qualities make a good mentor?", "Are teachers less influential than they used to be?", "Do celebrities have too much influence on young people?", "How can managers motivate their staff?"] },
  { id: "p2-5", card: "Describe a piece of technology that you find very useful.", bullets: ["what it is", "when you started using it", "how often you use it"], explain: "and explain why it is so useful to you.",
    p3: ["Has technology made people's lives more stressful or less stressful?", "Should children learn to use technology at school from a young age?", "What are the risks of relying too much on technology?", "How might artificial intelligence change the workplace?"] },
  { id: "p2-6", card: "Describe a book or article that changed the way you think about something.", bullets: ["what it was", "when you read it", "what it was about"], explain: "and explain how it changed your thinking.",
    p3: ["Do people read less than they used to?", "How is reading news online different from reading a newspaper?", "Should governments control what information is published online?", "Why do some books stay popular for a very long time?"] },
  { id: "p2-7", card: "Describe a time when you helped someone.", bullets: ["who you helped", "what the situation was", "what you did"], explain: "and explain how you felt about helping this person.",
    p3: ["Do people in big cities help each other less than people in small towns?", "Should helping others be taught at school?", "Why do some people choose to volunteer?", "Is it the government's job or the community's job to help people in difficulty?"] },
  { id: "p2-8", card: "Describe a company or business that you admire.", bullets: ["what the company is", "what it does", "how you know about it"], explain: "and explain why you admire it.",
    p3: ["What makes a business successful in the long term?", "Should companies be responsible for protecting the environment?", "Are small businesses more important to an economy than large companies?", "How has online shopping affected local businesses?"] },
  { id: "p2-9", card: "Describe an occasion when you had to wait a long time for something.", bullets: ["what you were waiting for", "where you were", "how long you waited"], explain: "and explain how you felt while you were waiting.",
    p3: ["Are people today less patient than in the past?", "In what situations is it important to be patient?", "How can businesses reduce waiting times for customers?", "Is waiting always a waste of time?"] },
  { id: "p2-10", card: "Describe a traditional festival that is important in your country.", bullets: ["what the festival is", "when it takes place", "what people do during it"], explain: "and explain why it is important to people.",
    p3: ["Why are traditional festivals important?", "Are festivals becoming too commercial?", "How do young people celebrate festivals differently from older people?", "Should schools teach children about traditional customs?"] },
  { id: "p2-11", card: "Describe a time when you received excellent customer service.", bullets: ["where it was", "what happened", "who served you"], explain: "and explain why you think the service was excellent.",
    p3: ["What makes good customer service?", "Will AI and robots replace customer service staff?", "Why do some companies provide poor service?", "Is the customer always right?"] },
  { id: "p2-12", card: "Describe a goal you would like to achieve in the next few years.", bullets: ["what the goal is", "why you chose it", "what you are doing to achieve it"], explain: "and explain how you will feel when you achieve it.",
    p3: ["Why is it important to set goals?", "Do people set more ambitious goals now than in the past?", "Should parents set goals for their children?", "What should people do when they fail to reach a goal?"] },
  { id: "p2-13", card: "Describe an important lesson you learned at university.", bullets: ["what the lesson was", "when and how you learned it", "who was involved"], explain: "and explain why this lesson was important to you.",
    p3: ["What is the main purpose of a university education?", "Is it better to study abroad or in your own country?", "Should university education be free?", "How will universities change in the future?"] },
  { id: "p2-14", card: "Describe a time when you were in a place that was very crowded.", bullets: ["where it was", "when you were there", "why it was crowded"], explain: "and explain how you felt about being there.",
    p3: ["Why do people like going to crowded places such as festivals or shopping centres?", "How can cities deal with overcrowding?", "Do you think public places will become more or less crowded in the future?", "Is living in a crowded city bad for people's health?"] }
];

/* ---------- BẪY CHÍNH TẢ NGHE (dữ liệu để app tự sinh câu) ---------- */
const SPELL = {
  surnames: ["Fitzgerald","Whitworth","Pemberton","Hutchinson","Llewellyn","Featherstone","McAllister","Ashcombe","Thackeray","Gallagher","Kavanagh","Montgomery","Brannigan","Carrington","Dempsey","Ellsworth","Farrington","Gilchrist","Haddington","Kingsley","Lockwood","Merriweather","Nightingale","Prescott","Quigley","Rutherford","Thornbury","Underwood","Vaughan","Wetherby","Yardley","Jefferies","Matthews","Phillips","Rossiter","Ogilvie","Hargreaves","Bellamy","Cottrell","Sinclair"],
  streets: ["Thornbury","Hawthorn","Kingsway","Ashdown","Beechwood","Coleridge","Darlington","Elmhurst","Foxglove","Greenacre","Hollybush","Juniper","Larkfield","Meadowbank","Newhaven","Orchard","Pinewood","Queensbury","Ravenscourt","Sherwood","Tennyson","Wexford","Wykeham","Abbotsford","Cheltenham"],
  streetTypes: ["Road","Street","Lane","Avenue","Crescent","Close","Drive"],
  towns: ["Whitchurch","Bramley","Ashby","Kettering","Loughborough","Barnstaple","Chippenham","Dorchester","Guildford","Harrogate","Keswick","Ludlow","Malvern","Penrith","Salisbury","Tewkesbury","Wokingham","Yeovil"],
  months: ["January","February","March","April","May","June","July","August","September","October","November","December"],
  days: ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"]
};

/* ---------- ĐỀ ĐO ĐẦU VÀO / NGUỒN ĐỀ ---------- */
const LINKS = {
  familiar: "https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/ielts-familiarisation-test",
  bcListening: "https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/academic/listening",
  bcReading: "https://takeielts.britishcouncil.org/prepare/ielts-free-practice-mock-tests/academic/reading",
  ieltsSample: "https://www.ielts.org/take-a-test/preparation-resources/sample-test-questions/academic-test",
  chatgpt: "https://chatgpt.com/",
  gemini: "https://gemini.google.com/app",
  claude: "https://claude.ai/new"
};
