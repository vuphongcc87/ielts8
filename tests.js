/* Đề Nghe, Đọc TỰ SOẠN cho app IELTS 8.0 (Đợt 2, 28/11/2026).
   Bài đọc, hội thoại, câu hỏi đều do PA viết, không chép sách. Số liệu trong bài là minh họa.
   Kiểu nhóm câu hỏi:
   tfng / ynng: chọn TRUE-FALSE-NOT GIVEN / YES-NO-NOT GIVEN
   headings / summary / endings: chọn chữ trong danh sách options
   mcq: trắc nghiệm, opts = [[chữ, nội dung], ...]
   gap / form / notes: gõ chữ, a = danh sách đáp án được chấp nhận, digits = so riêng chữ số
   k (trên từng câu): dạng lỗi riêng để thống kê sổ lỗi */

const READ_TESTS = [
{
  id: "r1", title: "Đề Đọc tự soạn 1",
  passages: [
  {
    title: "Bees on the rooftops",
    paras: [
      ["A", "Over the past twenty years, beehives have appeared on the roofs of hotels, office blocks, universities and even concert halls in many of the world's largest cities. In some European capitals the number of registered urban hives has risen several times over within a single decade. For supporters, keeping bees in the city is an easy way for busy urban residents to reconnect with nature, and many companies advertise their rooftop hives as proof of their commitment to the environment. Yet a growing number of ecologists have begun to question whether the trend is as beneficial as it appears."],
      ["B", "The enthusiasm for urban hives grew largely out of public concern about the decline of bees. News reports in the early 2000s described honeybee colonies collapsing on a large scale, and many people concluded that adding more hives would help to solve the problem. Ecologists point out, however, that the honeybee is only one of thousands of bee species, and it is far from the most threatened. Honeybees are managed animals, rather like farm livestock: when colonies die, beekeepers can replace them by dividing healthy colonies or buying new queens. Wild bees, by contrast, have no keeper, and it is these species, many of which live alone and nest in the ground, whose numbers have fallen most sharply."],
      ["C", "The central concern is competition for food. A single honeybee colony may contain tens of thousands of workers in summer, and together they can collect a remarkable quantity of nectar and pollen from the surrounding area. Where hives are densely packed, as they increasingly are in some city centres, researchers have found that the amount of pollen available per bee falls well below what is needed. Wild bees, which typically fly only a few hundred metres from their nests, cannot simply move elsewhere when the flowers nearby have been stripped. One study of a large city found that the areas with the highest density of hives were also those where wild bee species had become hardest to find, although the authors were careful to note that this did not prove that one caused the other."],
      ["D", "There are also concerns about disease. Honeybees can carry viruses and parasites that may be passed to wild bees when both visit the same flowers. Commercial beekeepers usually monitor their colonies closely and treat infections, but the standard of care among hobbyists varies widely. Some urban beekeepers have attended only a short introductory course, and hives that are poorly managed can become sources of infection for the wider bee population."],
      ["E", "None of this means that cities are bad places for bees. In fact, urban areas can support a surprising variety of wild species, partly because gardens, parks and railway embankments often contain a wider range of flowering plants than the intensively farmed countryside around them. Many cities are also free from the pesticides that are routinely sprayed on crops. The problem, ecologists argue, is not that bees live in cities but that the number of managed hives has grown faster than the supply of food."],
      ["F", "For this reason, many specialists now recommend a change of focus. Rather than installing new hives, they suggest, companies and individuals who want to help bees should plant flowers that bloom at different times of year, leave areas of grass uncut, and provide nesting sites such as bare patches of soil or small piles of dead wood. Several cities have begun to require beekeepers to register their hives so that numbers can be monitored, and a few have discussed setting an upper limit on hives in each district. As one researcher put it, 'If you want to save the bees, plant a garden rather than buy a hive.'"]
    ],
    groups: [
      { type: "tfng", instr: "Do the following statements agree with the information given in Reading Passage 1? Choose TRUE, FALSE or NOT GIVEN.",
        items: [
          { n: 1, q: "The number of urban beehives has increased greatly in some European capitals.", a: "TRUE", why: "Đoạn A: 'risen several times over within a single decade' = tăng gấp nhiều lần." },
          { n: 2, q: "Most companies with rooftop hives sell the honey their bees produce.", a: "NOT GIVEN", why: "Đoạn A chỉ nói công ty quảng cáo tổ ong để chứng tỏ quan tâm môi trường. Bài không nhắc chuyện bán mật." },
          { n: 3, q: "Honeybees are among the most endangered bee species.", a: "FALSE", why: "Đoạn B: honeybee 'is far from the most threatened', ngược với câu hỏi." },
          { n: 4, q: "Many wild bee species live on their own rather than in colonies.", a: "TRUE", why: "Đoạn B: 'many of which live alone'." },
          { n: 5, q: "Researchers proved that a high density of hives caused the loss of wild bees in one city.", a: "FALSE", why: "Đoạn C: tác giả nghiên cứu nói rõ 'this did not prove that one caused the other'. Bẫy: có liên hệ nhưng KHÔNG chứng minh nguyên nhân." },
          { n: 6, q: "Hobbyist beekeepers are more likely than commercial beekeepers to use chemical treatments.", a: "NOT GIVEN", why: "Đoạn D so sánh mức chăm sóc, không nói ai dùng thuốc hóa học nhiều hơn. Đừng tự suy." }
        ] },
      { type: "gap", instr: "Complete the sentences below. Choose NO MORE THAN TWO WORDS from the passage for each answer.",
        items: [
          { n: 7, q: "When honeybee colonies die, beekeepers can divide healthy colonies or buy new ___.", a: ["queens"], why: "Đoạn B: 'buying new queens'." },
          { n: 8, q: "Many wild bees make their nests in the ___.", a: ["ground", "the ground"], why: "Đoạn B: 'nest in the ground'." },
          { n: 9, q: "Wild bees usually fly no more than a few hundred ___ from their nests.", a: ["metres", "meters"], why: "Đoạn C: 'a few hundred metres'." },
          { n: 10, q: "Some urban beekeepers have only attended a short ___.", a: ["introductory course"], why: "Đoạn D: 'a short introductory course'. Đủ 2 chữ mới đúng." },
          { n: 11, q: "Unlike farmland, many cities are free from the ___ that are sprayed on crops.", a: ["pesticides"], why: "Đoạn E: 'free from the pesticides'. Nhớ số nhiều." },
          { n: 12, q: "Specialists recommend leaving some areas of ___ uncut.", a: ["grass"], why: "Đoạn F: 'leave areas of grass uncut'." },
          { n: 13, q: "Some cities now require beekeepers to ___ their hives so that numbers can be monitored.", a: ["register"], why: "Đoạn F: 'require beekeepers to register their hives'." }
        ] }
    ]
  },
  {
    title: "The science of putting things off",
    paras: [
      ["A", "Almost everyone procrastinates at some point, but for a significant minority of people the habit is chronic. Surveys in several countries suggest that around one adult in five regularly delays important tasks to the point where it damages their work, finances or health. For a long time, procrastination was treated as a simple failure of time management: people who put things off, it was assumed, just needed better calendars and to-do lists. Over the last two decades, however, psychologists have arrived at a rather different explanation."],
      ["B", "According to this newer view, procrastination is primarily a problem of managing emotions rather than time. When a task makes us feel anxious, bored, confused or insecure, avoiding it brings immediate relief. The relief is real, but it is short-lived, and it comes at a cost: the task remains undone, and the negative feelings associated with it often grow stronger. Researchers describe this as a classic trade-off between short-term mood and long-term goals, in which the present self repeatedly wins at the expense of the future self."],
      ["C", "Brain-imaging studies have offered some support for this account. In one experiment, participants who scored highly on a questionnaire measuring procrastination were found to have a larger amygdala, a region of the brain involved in processing threats, and weaker connections between that region and areas associated with planning and self-control. The researchers suggested that chronic procrastinators may be more sensitive to the negative consequences of an action and less able to regulate that response. They acknowledged, though, that the study could not show whether these differences were a cause or a result of the behaviour."],
      ["D", "One striking finding concerns the way procrastinators think about their future selves. In studies where people were asked to imagine themselves ten years from now, those who procrastinated most tended to describe their future self almost as a stranger. When participants were helped to feel more connected to their future selves, for example by writing a letter to the person they would be in a decade, their tendency to delay tasks decreased modestly."],
      ["E", "If procrastination is driven by emotion, then tools designed purely to organise time are likely to have limited effect. Several studies have found that people who forgive themselves after procrastinating are less likely to do so again, apparently because self-forgiveness reduces the negative feelings attached to the task. This runs against the common belief that being hard on oneself is the best way to change behaviour. Other techniques focus on making the first step as small as possible: committing to work on a task for just five minutes, for instance, lowers the emotional barrier to starting, and people frequently continue once they have begun."],
      ["F", "None of this suggests that practical strategies are useless. Breaking a large project into clearly defined stages, removing distractions such as phone notifications and setting deadlines that are checked by someone else all have some evidence behind them. The difference is in how they are understood. Rather than tricks for squeezing more work into the day, psychologists now see them as ways of making tasks feel less threatening, which addresses what they believe to be the real source of the problem."]
    ],
    groups: [
      { type: "headings", instr: "Reading Passage 2 has six paragraphs, A to F. Choose the correct heading for each paragraph from the list of headings.",
        options: [["i", "A link between brain structure and delay"], ["ii", "Why harsh self-criticism may backfire"], ["iii", "A widespread problem and an outdated explanation"], ["iv", "The financial cost of delay"], ["v", "Feeling distant from the person we will become"], ["vi", "Old techniques given a new purpose"], ["vii", "Escaping unpleasant feelings at a price"], ["viii", "Training the brain to concentrate for longer"]],
        items: [
          { n: 14, q: "Paragraph A", a: "iii", why: "Đoạn A: thói quen phổ biến (1/5 người lớn) và cách giải thích cũ (quản lý thời gian). Bẫy: iv chỉ là chi tiết nhỏ 'finances'." },
          { n: 15, q: "Paragraph B", a: "vii", why: "Đoạn B: né việc cho nhẹ lòng ngay ('immediate relief') nhưng phải trả giá ('comes at a cost')." },
          { n: 16, q: "Paragraph C", a: "i", why: "Đoạn C: chụp não, amygdala lớn hơn ở người hay trì hoãn." },
          { n: 17, q: "Paragraph D", a: "v", why: "Đoạn D: người hay trì hoãn thấy bản thân 10 năm sau 'almost as a stranger'." },
          { n: 18, q: "Paragraph E", a: "ii", why: "Đoạn E: tự tha thứ hiệu quả hơn, trái với niềm tin 'being hard on oneself'." },
          { n: 19, q: "Paragraph F", a: "vi", why: "Đoạn F: mẹo cũ (chia nhỏ, tắt thông báo, hạn chót) được hiểu theo mục đích mới: làm việc bớt đáng sợ." }
        ] },
      { type: "mcq", instr: "Choose the correct letter, A, B, C or D.",
        items: [
          { n: 20, q: "According to paragraph A, procrastination was traditionally seen as", opts: [["A", "a sign of laziness."], ["B", "a lack of organisational skill."], ["C", "an emotional disorder."], ["D", "a problem mainly affecting students."]], a: "B", why: "Đoạn A: 'a simple failure of time management', cần lịch và danh sách việc = kỹ năng tổ chức." },
          { n: 21, q: "What does the writer say about the relief that comes from avoiding a task?", opts: [["A", "It helps people return to the task with more energy."], ["B", "It is imagined rather than genuinely felt."], ["C", "It lasts only a short time."], ["D", "It reduces negative feelings about the task."]], a: "C", why: "Đoạn B: 'The relief is real, but it is short-lived'. B sai vì 'real'; D ngược vì cảm xúc xấu còn tăng." },
          { n: 22, q: "What did the researchers in the brain-imaging study admit?", opts: [["A", "Their sample was too small."], ["B", "They could not establish the direction of cause and effect."], ["C", "Their questionnaire was unreliable."], ["D", "The amygdala is not linked to self-control."]], a: "B", why: "Đoạn C: 'could not show whether these differences were a cause or a result'." },
          { n: 23, q: "Writing a letter to one's future self", opts: [["A", "stopped most participants from procrastinating."], ["B", "made participants more anxious about the future."], ["C", "slightly reduced the tendency to delay."], ["D", "had no measurable effect."]], a: "C", why: "Đoạn D: 'decreased modestly' = giảm nhẹ. A quá mạnh." }
        ] },
      { type: "summary", instr: "Complete the summary using the list of words, A to G, below.",
        options: [["A", "self-forgiveness"], ["B", "discipline"], ["C", "first"], ["D", "final"], ["E", "another person"], ["F", "a calendar"], ["G", "anxiety"]],
        items: [
          { n: 24, q: "Contrary to popular belief, people who show ___ after delaying a task are less likely to delay again.", a: "A", why: "Đoạn E: 'people who forgive themselves... are less likely to do so again'." },
          { n: 25, q: "Another approach is to make the ___ step of a task as small as possible.", a: "C", why: "Đoạn E: 'making the first step as small as possible'." },
          { n: 26, q: "Practical methods such as deadlines checked by ___ also have some evidence behind them.", a: "E", why: "Đoạn F: 'deadlines that are checked by someone else' = another person." }
        ] }
    ]
  },
  {
    title: "Can experts see the future?",
    paras: [
      ["A", "Every year, governments, businesses and individuals spend vast sums on predictions. Economists forecast growth and inflation, political analysts predict election results, and technology consultants announce which inventions will transform daily life. Given the money and attention devoted to these forecasts, one might expect their accuracy to be carefully measured. Remarkably, it rarely is. Most predictions are made, reported and then quietly forgotten, and the people who make them are seldom held to account."],
      ["B", "The most influential attempt to measure expert judgement was a long-term study in which several hundred specialists in politics and economics were asked to make thousands of predictions about events over the following years. When the results were finally assessed, the average expert performed only slightly better than chance, and in some areas worse than simple statistical rules, such as assuming that the current situation would continue. The finding was widely reported as showing that experts were no better than 'dart-throwing monkeys', but this summary, in my view, misses the more interesting result."],
      ["C", "That result was that some forecasters were consistently better than others, and that the difference had little to do with their qualifications, their political opinions or even their access to confidential information. What distinguished the more accurate forecasters was the way they thought. The weaker performers tended to organise their thinking around one big idea and to interpret every new event in its light; they expressed great confidence and rarely changed their minds. The stronger performers drew on many sources, were comfortable with uncertainty, and adjusted their forecasts frequently as new information arrived. Unfortunately, it is precisely the first group whose confident, simple messages are most attractive to the media."],
      ["D", "Later research went further. In a series of forecasting tournaments, thousands of volunteers, most of them with no special expertise, were asked to estimate the probability of world events, such as whether a particular government would fall within six months. A small proportion of these volunteers turned out to be remarkably accurate, and, crucially, they remained accurate year after year, which suggests that their success was not a matter of luck. When they were placed in teams and given basic training in probability, their performance improved further. I find it hard to think of a stronger argument that good judgement is a skill that can be developed rather than a gift that some people simply possess."],
      ["E", "It would be wrong, however, to conclude that the future can be predicted if only the right people are found. The tournaments focused on questions that would be answered within a year or so, and accuracy fell sharply as the time horizon lengthened. Beyond about five years, even the best forecasters performed little better than chance. Some events, such as financial crises or major technological breakthroughs, may be inherently unpredictable, because they depend on countless interactions that no one can observe in full."],
      ["F", "What, then, should we do with predictions? The answer, I believe, is not to abandon them, since decisions about the future have to be made somehow, but to change the way they are expressed and judged. Forecasts should be stated as probabilities rather than certainties, and they should be specific enough to be checked. Organisations that rely on predictions should keep records of them and compare them with what actually happened. Such steps sound obvious, yet they are surprisingly rare. Until they become normal practice, the most confident voices will continue to be heard most loudly, whatever their record."]
    ],
    groups: [
      { type: "ynng", instr: "Do the following statements agree with the claims of the writer in Reading Passage 3? Choose YES, NO or NOT GIVEN.",
        items: [
          { n: 27, q: "The accuracy of most predictions is carefully checked.", a: "NO", why: "Đoạn A: 'Remarkably, it rarely is' = hiếm khi được kiểm." },
          { n: 28, q: "The popular summary of the long-term study overlooked its most important finding.", a: "YES", why: "Đoạn B: 'this summary, in my view, misses the more interesting result'. Có 'in my view' là quan điểm tác giả." },
          { n: 29, q: "Forecasters with access to confidential information made the most accurate predictions.", a: "NO", why: "Đoạn C: khác biệt 'had little to do with... access to confidential information'." },
          { n: 30, q: "The media tend to favour forecasters who express simple ideas with great confidence.", a: "YES", why: "Đoạn C: nhóm tự tin, thông điệp đơn giản 'most attractive to the media'." },
          { n: 31, q: "Volunteers in the forecasting tournaments were paid for taking part.", a: "NOT GIVEN", why: "Đoạn D không nói chuyện trả tiền." },
          { n: 32, q: "Good judgement about the future can be improved through training.", a: "YES", why: "Đoạn D: được huấn luyện thì 'performance improved further', và tác giả gọi đó là 'a skill that can be developed'." }
        ] },
      { type: "mcq", instr: "Choose the correct letter, A, B, C or D.",
        items: [
          { n: 33, q: "According to paragraph B, in some areas the experts", opts: [["A", "did better than simple statistical rules."], ["B", "did worse than assuming that nothing would change."], ["C", "refused to make predictions."], ["D", "became more accurate over longer periods."]], a: "B", why: "Đoạn B: 'worse than simple statistical rules, such as assuming that the current situation would continue'." },
          { n: 34, q: "The more accurate forecasters in the first study", opts: [["A", "shared similar political opinions."], ["B", "relied on one main theory."], ["C", "frequently revised their predictions."], ["D", "had better qualifications."]], a: "C", why: "Đoạn C: 'adjusted their forecasts frequently'. B là nhóm yếu." },
          { n: 35, q: "Why does the writer mention that the best volunteers remained accurate year after year?", opts: [["A", "to show that their success was not due to chance"], ["B", "to explain why they were placed in teams"], ["C", "to criticise the design of the tournaments"], ["D", "to compare them with professional experts"]], a: "A", why: "Đoạn D: 'which suggests that their success was not a matter of luck'." },
          { n: 36, q: "What does the writer say about predictions more than five years ahead?", opts: [["A", "They can be improved by teamwork."], ["B", "They are hardly more reliable than guesses."], ["C", "They are essential for financial planning."], ["D", "Governments should stop making them."]], a: "B", why: "Đoạn E: 'little better than chance' = gần như đoán mò." }
        ] },
      { type: "endings", instr: "Complete each sentence with the correct ending, A to F, below.",
        options: [["A", "be stated in terms of probability rather than certainty."], ["B", "estimate how likely particular events were."], ["C", "be made only by trained specialists."], ["D", "involve too many interacting factors to observe completely."], ["E", "record forecasts and check them against real outcomes."], ["F", "focus mainly on events more than five years ahead."]],
        items: [
          { n: 37, q: "Forecasting tournaments asked volunteers to", a: "B", why: "Đoạn D: 'asked to estimate the probability of world events'." },
          { n: 38, q: "Some events may be impossible to predict because they", a: "D", why: "Đoạn E: 'depend on countless interactions that no one can observe in full'." },
          { n: 39, q: "The writer believes that forecasts should", a: "A", why: "Đoạn F: 'stated as probabilities rather than certainties'." },
          { n: 40, q: "Organisations that rely on predictions should", a: "E", why: "Đoạn F: 'keep records of them and compare them with what actually happened'." }
        ] }
    ]
  }
  ]
}
];

/* Nghe: A = giọng nữ, B = giọng nam, N = người dẫn (giọng nam). */
const LISTEN_TESTS = [
{
  id: "l1", title: "Đề Nghe tự soạn 1",
  parts: [
  {
    name: "Part 1", topic: "Đăng ký lớp nấu ăn",
    intro: "You will hear a woman phoning a community centre to book a cookery course.",
    script: [
      ["B", "Good morning, Riverside Community Centre. How can I help?"],
      ["A", "Hi. I'm calling about the evening cookery classes. I saw that you run a few different courses."],
      ["B", "That's right. At the moment we have Italian, Thai and vegetarian cooking. Which one were you interested in?"],
      ["A", "Well, I was going to do Thai, but my friend did it last year and said it was mostly curries, so I think I'd prefer the vegetarian course."],
      ["B", "Lovely. That one runs twice a week, so you can choose the day. There's a group on Tuesdays and another on Thursdays."],
      ["A", "Tuesday would be best for me. Oh, actually, no. I've just remembered I have a yoga class on Tuesdays. Can you put me down for Thursday?"],
      ["B", "No problem. Thursday it is. The class starts at half past seven and finishes at nine thirty."],
      ["A", "Half past seven. That's fine, I finish work at six."],
      ["B", "And the cost is eighteen pounds per session, which includes all the ingredients."],
      ["A", "Eighteen. That's a bit more than I expected, but if the ingredients are included, that's fair."],
      ["B", "Can I take your name, please?"],
      ["A", "Yes, it's Rachel Hargreaves."],
      ["B", "Could you spell the surname for me?"],
      ["A", "Sure. H, A, R, G, R, E, A, V, E, S."],
      ["B", "Thank you. And your address?"],
      ["A", "It's 42 Ellesmere Road. That's E, double L, E, S, M, E, R, E."],
      ["B", "Got it. And a contact number?"],
      ["A", "My mobile is oh, double seven, eight, four. Two, one, nine. Five, oh, six."],
      ["B", "Thanks. Now, you'll need to bring a few things to each class. Most people wear an apron, and you'll also need a container, so that you can take home whatever you've cooked."],
      ["A", "An apron and a container. OK."],
      ["B", "And just so you know, there's a ten percent discount if you book with a friend."],
      ["A", "Oh, really? My neighbour might be interested. I'll ask her."],
      ["B", "Great. One last question. How did you hear about the course? We like to know which advertising works."],
      ["A", "I think it was on the local radio. Oh no, sorry, it was in the newspaper. My husband showed me the advert."],
      ["B", "Perfect, thank you. We'll see you on Thursday."]
    ],
    groups: [
      { type: "form", instr: "Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.", heading: "Riverside Community Centre: Cookery course booking",
        items: [
          { n: 1, q: "Course: ___ cooking", a: ["vegetarian"], why: "Chị ấy định học Thai nhưng đổi sang 'the vegetarian course'.", k: "Người nói đổi ý" },
          { n: 2, q: "Day: ___", a: ["thursday", "thursdays"], why: "Nói Tuesday trước rồi sửa: 'put me down for Thursday'.", k: "Người nói đổi ý" },
          { n: 3, q: "Start time: ___ pm", a: ["7.30", "7:30", "730", "07:30", "19:30", "19.30"], why: "'starts at half past seven' = 7.30.", k: "Số, ngày, giờ, giá" },
          { n: 4, q: "Cost per session: £___", a: ["18", "18.00", "£18"], why: "'eighteen pounds per session'.", k: "Số, ngày, giờ, giá" },
          { n: 5, q: "Name: Rachel ___", a: ["hargreaves"], why: "Đánh vần H-A-R-G-R-E-A-V-E-S.", k: "Chính tả tên, chữ" },
          { n: 6, q: "Address: ___ Road", a: ["42 ellesmere"], why: "'42 Ellesmere Road', E-double L-E-S-M-E-R-E. Phải có số nhà.", k: "Chính tả tên, chữ" },
          { n: 7, q: "Mobile: ___", a: ["07784219506"], digits: true, why: "'oh, double seven, eight, four...' = 07784 219 506.", k: "Số, ngày, giờ, giá" },
          { n: 8, q: "Bring: an apron and a ___", a: ["container"], why: "'you'll also need a container'." },
          { n: 9, q: "Discount: 10% if you book with a ___", a: ["friend"], why: "'a ten percent discount if you book with a friend'. 'neighbour' là bẫy." },
          { n: 10, q: "Heard about course from: the ___", a: ["newspaper", "local newspaper"], why: "Nói radio trước rồi sửa: 'it was in the newspaper'.", k: "Người nói đổi ý" }
        ] }
    ]
  },
  {
    name: "Part 2", topic: "Giới thiệu khu bảo tồn",
    intro: "You will hear a volunteer coordinator talking to new volunteers at a nature reserve.",
    script: [
      ["N", "Good morning, everyone, and welcome to Marsh End Nature Reserve. My name's Daniel, and I coordinate the volunteer programme here. Before you start, I'd like to give you a bit of background and explain how the day will work."],
      ["N", "The reserve was opened to the public in 1998. Before that, the land was used for growing potatoes and wheat, and many people assume it was always a wetland. In fact, the lakes you can see today were created when the farm was flooded deliberately, in order to attract wading birds."],
      ["N", "We're very proud that the reserve now has more than two hundred species of bird. However, the thing visitors most often come to see isn't a bird at all. It's our population of otters, which returned to the river about ten years ago after an absence of several decades."],
      ["N", "Now, a few words about the volunteer programme. We currently have about sixty regular volunteers. Some of them are retired, but the largest group is actually university students, who often join to gain experience for a career in conservation."],
      ["N", "Volunteers do a wide range of jobs. In spring, a lot of time goes into counting nesting birds. But at this time of year, in autumn, the main task is cutting back the reeds, which would otherwise take over the open water."],
      ["N", "As for what you need to bring. We provide gloves and tools, so please don't bring your own. What you will need is waterproof boots, as some paths are very muddy. And do bring something to eat, because the café is closed on weekdays."],
      ["N", "Right, let me tell you about today's schedule. We'll meet at the visitor centre at nine o'clock. Actually, sorry, there's been a change today, so we'll meet at the boathouse instead, which is next to the main lake. From there, you'll work in small groups until lunch, which is at twelve thirty."],
      ["N", "In the afternoon, we'll be repairing the fence along the northern edge of the reserve. We aim to finish by four, and there's a short meeting at the end of the day where you can give us your feedback."],
      ["N", "Finally, safety. The most important rule is that no one works alone near the water. And if you see an injured animal, please don't touch it. Report it to a member of staff, who will contact the local wildlife hospital."]
    ],
    groups: [
      { type: "mcq", instr: "Choose the correct letter, A, B or C.",
        items: [
          { n: 11, q: "Before 1998, the land at Marsh End was used for", opts: [["A", "grazing animals."], ["B", "growing crops."], ["C", "a wetland."]], a: "B", why: "'used for growing potatoes and wheat'. C là điều người ta hay tưởng." },
          { n: 12, q: "The lakes were created in order to", opts: [["A", "attract certain birds."], ["B", "prevent flooding."], ["C", "provide fishing."]], a: "A", why: "'flooded deliberately, in order to attract wading birds'." },
          { n: 13, q: "What do visitors most often come to see?", opts: [["A", "rare birds"], ["B", "the lakes"], ["C", "otters"]], a: "C", why: "'isn't a bird at all. It's our population of otters'." },
          { n: 14, q: "The largest group of volunteers is", opts: [["A", "retired people."], ["B", "university students."], ["C", "local residents."]], a: "B", why: "'Some of them are retired, but the largest group is actually university students'." },
          { n: 15, q: "In autumn, the volunteers' main job is", opts: [["A", "counting nesting birds."], ["B", "cutting back reeds."], ["C", "repairing paths."]], a: "B", why: "Đếm chim là mùa xuân. Mùa thu: 'cutting back the reeds'." }
        ] },
      { type: "notes", instr: "Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.", heading: "Volunteer day: notes",
        items: [
          { n: 16, q: "Bring: waterproof ___", a: ["boots"], why: "'What you will need is waterproof boots'. Găng tay thì khu bảo tồn phát." },
          { n: 17, q: "Bring: something to ___ (café closed on weekdays)", a: ["eat"], why: "'do bring something to eat'." },
          { n: 18, q: "Today's meeting point: the ___", a: ["boathouse"], why: "Nói visitor centre trước rồi sửa: 'we'll meet at the boathouse instead'.", k: "Người nói đổi ý" },
          { n: 19, q: "Afternoon task: repairing the ___", a: ["fence"], why: "'repairing the fence along the northern edge'." },
          { n: 20, q: "Injured animal: tell a member of ___", a: ["staff"], why: "'Report it to a member of staff'." }
        ] }
    ]
  }
  ]
}
];
