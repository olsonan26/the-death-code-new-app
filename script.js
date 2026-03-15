/**
 * ═══════════════════════════════════════════════════════
 *  Personal Year Cycle — App Script
 *  State machine: "form" → "loading" → "results"
 * ═══════════════════════════════════════════════════════
 */

'use strict';

/* ─────────────────────────────────────────────────────────
   SQUARE PAYMENT CONFIG
   ───────────────────────────────────────────────────────── */
// Ill PASTE SQUARE PAYMENT LINK HERE LATER
const SQUARE_PAYMENT_LINK_URL = "PASTE_YOUR_SQUARE_PAYMENT_LINK_HERE";

/* ─────────────────────────────────────────────────────────
   LOADING COPY (suspense lines, cycled every 800ms)
   ───────────────────────────────────────────────────────── */
const LOADING_LINES = [
  "Reading the vibrational field…",
  "Mapping your birth frequency…",
  "Calculating your personal numerology…",
  "Cross-referencing the cosmic calendar…",
  "Decoding your energetic blueprint…",
  "Aligning the year's vibrational currents…",
  "Synthesising your cycle pattern…",
  "Unveiling your Personal Year number…",
  "Almost there — insight inbound…",
  "Completing your vibrational scan…",
];

/* ─────────────────────────────────────────────────────────
   PY DESCRIPTIONS DATA
   ───────────────────────────────────────────────────────── */
const PY_DESCRIPTIONS = {
  1: `This year offers a series of new opportunities and experiences for you to work with. This is a time for progress, and any new venture, prospects, or career changes you may be offered are timely. Although several directions will open doors to you, it is not something you should rush into, as the first offer you take may not be as good as other possibilities that may follow.

However, if you're in a stable position and have been shortlisted for promotion, you should step forward when the offer is presented, especially if you know you're well suited for the job. It is likely you have a hunch or feeling that you need to improve your circumstances, work or living conditions, such that you can progress and further develop a lifestyle to your liking.

Even though there are new paths opening for you, there may be unfinished matters that require your attention from last year. If this is the case, you should get matters sorted as quickly as possible, or you may experience delays and problems that have been dragged from last year to the present, and they could distract you from progressing your personal development.`,

  2: `This entire year will feel differently paced compared to the events and initiatives of last year. Although the previous twelve months likely provided new directions that stepped up the pace, now you will have to contend with being more patient and devote time to thinking and planning.

If any pressure is put on you to perform at a more intense pace than you feel you can handle, or that is comfortable, resistance will surface within you and anxiety levels may well increase. You need to remain calm, be conservative, and pace yourself throughout the year.

This is not a good time to spend more. Save, conserve cash, and pay close attention to yourself and your situation, and do not overindulge in expensive and unnecessary items, even if you think you deserve them.

Should any health matters arise that need attention, take the initiative and get them under control or seen to by a professional without delay. It is worth having a medical checkup to make sure that there is nothing hiding that might sneak up on you and cause you problems. So refrain from expensive purchases and reduce anything that may raise your stress levels and you should have a relatively peaceful year with time to yourself to enjoy. It is next year when the pace quickens and things become livelier, but for now, patience is the key to your success.`,

  3: `This year should raise your energy levels, especially when compared to last year. Now it's up to you to get on with projects and ideas you thought about over the last twelve months or so but could not pursue due to lack of time, money, or the inability to do so. Even though the previous year may have been filled with delays, the opportunity to put things on track is here.

Emotional matters may surface, and if you're sensitive or easily disrupted by others for any reason, this may cause you to react rather than respond. Give such moments a little thought before you act and this will help you maintain control and bring better results than otherwise may be experienced.

The year offers many exciting events, even travel, however best results will be achieved when you keep a solid, positive attitude. The year will also provide a reasonable amount of opportunity, but the outcome will depend on your aspirations, motives and mindset. There is a feeling this year will be more fulfilling, and so you will probably be in a good frame of mind.

It's worth noting: Listen to constructive advice from dependable people, even if you feel you can tackle anything that's placed before you. This is especially so if you are involved with exciting and potentially unfamiliar projects or activities. This is a year of self-expression and you need to get out and about and live a little.`,

  4: `The year holds a great deal of opportunity if you plan ahead, and get on with the work at hand, whatever field of work you're involved in. This is a time for getting serious with the tasks before you. Any work that requires your physical effort, where planning, designing or building is necessary, accept this as a component of your daily routines.

Make sure you have systems in place and manage your time. Be sensible with money, keep fit and eat wholesome foods and ensure you have sound sleeping habits. By doing so, a successful year should be achieved. Caution though, this is not a time to rush things. Maintain a steady pace, keep on track with your plans and you will find you'll make solid progress and secure your future.

Keep your eye on your work this year to avoid silly mistakes. This is a year where serious effort will result in great benefits to you. There is a saying: "When preparation meets opportunity, luck happens." So it is paramount you do not deviate off the main path, or from your work or duties.

Communication is very important and you should go out of your way to make sure that every effort is made to guarantee there is complete understanding between you and whomever else you are living, working or dealing with. There is also a strong probability of serious decisions that may need to be made based on unexpected events.`,

  5: `This year, a reasonable amount of change is due that will affect you and involve your time. This would be a good time to plan a trip or have greater interaction with people you may have some involvement with, like a group or club activity.

What you do now will have a strong impact on your future. This is an active time but you should show some time management, so time is not wasted and you don't end up taking on more than you can manage. You may feel capable of doing more than is expected of you; conversely, you may be more capable of performing well with all the extra activities.

Many opportunities can be expected and new conditions are advantageous. However, you may find yourself becoming restless and desiring different activities if some of your work becomes mundane or repetitive. Impatience, restlessness and the desire to off-load some work may enter your mind. This should be watched for and avoided; changes, sudden or hasty, may bring regrets. Good judgment is necessary.`,

  6: `This year you will find you have more responsibility than you may have anticipated and you will have to follow through with whatever is put before you. You have duties to perform at work and at home where family and any personal matters require your attention.

Your future position depends on your personal standards, and any benefits you provide others that you help to manage or assist. You should gain respect from those you associate with as long as your attitude is positive and productive. Caution though, expecting respect from others is not going to bring the results you've been looking for; let it come to you through your good deeds and actions.

This year you are well placed to take any position where there is need for your support and where you can improve situations in any team environment. Should you only seek to look after yourself, you might find disappointment and regret is your reward.

If you apply yourself constructively for the benefit of others, your actions will result in greater efficiency and the possibility of greater financial rewards for your efforts, making your input seem worthwhile. This year is all about helping others and making sure all is working in harmony in the home and workplace.`,

  7: `This is an interesting year for you as there are two paths to consider. There is the potential to gain more knowledge and become more aware of some aspect of your work or other special skills you have; or you may feel that what you are doing is no longer important and you may consider re-evaluating where you are headed in your career or life.

This is not a year where things can be expected to go at speed. Forcing any matters to attempt a faster outcome may result in you becoming frustrated and things going wrong. This will only give rise to your levels of anxiety and anyone you have close associations with, and friends may feel you are not quite yourself.

On a positive note, you are ready and in a position to advance yourself where your skills can be increased, but note, to do this, you will have to be prepared and able to perform whatever it takes to bring about the desired results.

This is a year where thinking is important. Your life, your future and what you are doing are all under the spotlight right now. Mental awareness is the key to your success this year. Work on perfecting your thinking, your life, and make sure you are in top physical form.`,

  8: `This year brings great promise to you if you apply yourself to all you are presented with. A great deal of drive and energy is stored within you and you are ready to get on with the job at hand. You may have ideas to improve your workplace or surroundings and therefore seek any possibility for promotion in your present position, or even look to an outside organization should the opportunity present itself.

Nothing will be gained for you by mere hoping. The time for you to act is now, whatever your ability or place in the job scene. You should be experiencing self-confidence with an air of authority and be ready to get on with your work with sustained effort, so apply yourself!

Caution is necessary with any money-making schemes where self-interest could become problematic from the work you are involved in. Any activities that offer risk or cause you to consider dangerous situations must be scrutinized. Due diligence should be undertaken without exception.

Brains count this year and nothing will be gained by any uncontrolled emotional outbursts or lack of personal discipline. It is important that you do not overestimate your ability. The year is all about financial and material changes. If you play your cards right and do not become involved with anything that puts your personal well-being and livelihood at risk, you should do well from your efforts this year.`,

  9: `This is an important year for you and you may find yourself in a position where something — your career, home, family or a loved one — may be in a situation where there is a conclusion of some sort forming. This could bring about a need for you to move on from where you are to another stage of living or working that is likely to affect your lifestyle. There is a need for change, and you should be feeling this, especially as the first few months of the year unfold.

Throughout the year, be prepared to cut some ties with what has been the normal run of things, and look forward to new directions and opportunities waiting down the road for your arrival near October and November.

Legal matters may enter for you to handle, and if there has been any reluctance for you to clear up any outstanding matters, it would be prudent on your part to have agreements set in place to ensure anything overlooked does not inadvertently cross your path.

There may be a few challenges and matters for which you find are uncertain about how things might turn out, but as the months roll by, you will realise it was necessary for some of the events that occurred to have happened, so you could find yourself in a better place than you may have otherwise thought. This is a year of change and transformation — a time for you to shed an old skin for a new one, and prepare for a new rewarding life next year.

In a nutshell, this is a tidy-up year. Get rid of any old matters that will hold you back and be ready for a new adventure, far superior than your past has offered.`,
};

/* ─────────────────────────────────────────────────────────
   PM DESCRIPTIONS DATA  (Personal Year × Month)
   ───────────────────────────────────────────────────────── */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

const PM_DESCRIPTIONS = {
  1: {
    January: `The month marks the beginning of a new cycle of your life. The whole year will be peppered with opportunities that the past months have denied you, and you are probably feeling the weight of the previous 12 months starting to lift from your shoulders, so this is a time for starting to look at new projects, possibly a new career. Keep your eyes open and your mind alert to potential opportunities coming your way.\n\nThe time is right to tidy up any loose ends, and it is time to take stock or make a checklist of what needs to be done, or just dumped from your life. If past burdens are not managed and dealt with soon, matters will be brought to your doorstep and you will have to revisit things all over again, slowing you down and hindering any attempt to get moving.\n\nThere will be thoughts about self-improvement and your way of living. This is a time to pace yourself and not rush into anything just yet. It is time to move forward by letting go of the past. However, your patience is required rather than pushing or forcing issues during this month. You may still feel unsettled for some months, as the importance this year has for you will not be well understood until October and November have come and gone. Right now, take care of any details and be stringent with your finances. Listen to your head at this time and not your heart. Patience will help the month go by as quietly as it can.`,
    February: `Good news. This month will be more active than last, and you should anticipate a livelier atmosphere and a feeling of wanting to get up and go. Last month you may have begun some new project or direction, but not much will have progressed to the stage where you thought it might be, and perhaps it may not eventuate further. It might be that you need to cut some things out to stop you from being dragged backward.\n\nA bright idea or two may cross your mind and seem like a good opportunity, but take care that all your bases are covered, for if things are not right, and in order, where the interests of others are concerned, disruptions may arise. It is quite possible you may be asked, or have a need, to make decisions that affect your emotions, or even those of others. It is worthwhile listening and having compassion about other people's problems or issues, but note, it is their problem and they have to work it through; otherwise you may end up taking the blame for things if you allow yourself to become too involved, so be careful.\n\nThe month will seek your being decisive on matters relating to communication on a variety of levels. Do not get hung up on small issues, treat most things with the attention they deserve and no more. This year is about your future, so be lighthearted and look for the benefits that will support your endeavors, and if you act tactfully, everyone will benefit and a good month will be the result.`,
    March: `This is a month where you will find you have to apply yourself, get in and work hard, and become involved with everything that's going on. There may be a problem to overcome and you will have to consider carefully what to do, so make sure you allow for any changes to your plans where necessary, but keep focused and on track.\n\nThis is an important month where time well spent now, and by sticking to your plans, will add strength to your future. For now, you must know where you're going and how you will achieve things. In many ways, LUCK is on your side if you're diligent and take no uncalculated risks. Work hard and win. You may have to deal with a personal matter or a past situation that makes things difficult for you, requiring your time and effort. Just apply yourself to what has to be done, be smart, take no risks without checking them out thoroughly, and do not lose sight of your goals once they are in place. Do not let anyone steer you in another direction, nor alter any important plans so much that they detract you from your desired outcomes.\n\nThen you will gain results from your efforts and the opportunity to do what you want later on. Take care of your health, with reference to your diet if necessary, and make time to rest. Being overanxious will not change anything. In fact, you may end up making a mountain out of a molehill, and realising later you really did not need to worry after all. However, this is not a time for dreaming, it is a time for action.`,
    April: `The month will provide an opportunity for you to get on with things. The time is right to put your plans into action. It will be a busy month, so pace yourself, and keep to a schedule. This is a good time to surge ahead; a progressive attitude to what you are working on is the main key to success this April. Last month may have been a more practical and routine period, but now you should be more able to do those things that you could not give your attention to before.\n\nChanges may be on the agenda in your life somehow, with new people, contacts, and interests opening doors to opportunity, so keep your eyes open and look for the openings. This is a time to meet and greet new people, entertain ideas, and establish yourself in the marketplace. If the door opens for some light travel, go for it. Be prepared for anything new and unexpected that might test your ability to get involved, as it will bring out your resourcefulness and creativity. Legal or important matters may arise from the past, and if so, you should give careful consideration to this as it can be to your advantage. Open your mind for progress; make any changes you think are beneficial in your home and associations, as this is a forward-moving month.`,
    May: `This month requires, and in some way makes demands on you to be more responsible, to manage your duties at home, and also with any business matters you may have. People close to you, your family and friends, need your consideration and understanding during May. Do not try to sidestep anyone that may want your help, as their neediness will soon pass and you may well profit from your help and support.\n\nMay brings a feeling of wanting to get up and go, the light is green, so you should be entertaining the idea of pushing ahead with any plans you have. There are many things to consider, so have a schedule and get moving. However, it's important you stick to your list and execute each matter in a timely way as this will ensure things are accomplished on time.\n\nBeing fair and reasonable between those you love and work with will bring good results. In business matters, more will be achieved through compromise, and a willingness to adjust, than through force or self-interest. Your plans may need some tweaking, but all should be going along fairly well if you follow the rules.`,
    June: `This month is a time where you will reflect and think about what has been happening over the past months. Even so, it will be hectic from all the responsibility sent your way to manage and work on. It might feel to you that your plans are going nowhere fast, but the year has provided green lights for you and lots of opportunities have already presented themselves. You may be wondering if you did the right thing or if you are headed in the right direction, maybe making the same mistakes as before. Provided you have done your due diligence, know that these concerns are timely, and you will be fine.\n\nIf you can, get away for a while to rest and relax, this would be helpful, and by doing so, you will gain, rather than trying to push matters and becoming frustrated. Be determined, as deep inside you, you know what you should be doing and what can be done. Find time for reading and research, think things through, take time out, but refrain from talking too much or making pressing demands on those around you.\n\nAny form of study, or looking into ideas that give you stimulation and motivate you, provides excellent forms of activity this month. Your state of mind is very important at this time and it is up to you to meet any financial obligations and responsibilities as they come up, otherwise your need for clear thinking may be clouded. Take care of your eating habits and engage in light exercise, this will help you clear any mental blocks.`,
    July: `During this month you will need to take hold of your plans and act in a more determined and serious manner. This is the time to push forward with regard to your ideas and ambitions. Good judgment on your part is essential and you should be clearer in your mind after the time you spent thinking and deliberating last month.\n\nThis is the month where you may possibly have to consider financial matters, for whatever reason. A good head and good management are the keys to your success this month as very little will be gained by dawdling and waiting. Get on and do those things you have been thinking about doing and push yourself to get the results you're after.\n\nGetting things going will cause you to feel more confident, and don't waste your time looking back over your shoulder. Do not strain over any money situation, but focus on your goals, and remember to smile to yourself often, for if you keep your head, are efficient, and do your homework, you should do well. A feeling of making good inroads may arise, and this will be the direct result of a well set out and actioned plan.`,
    August: `The month will decide how things will continue, possibly even linking your past with your future. This should cause you to feel the time is right to act, as previous delays should begin to fade away and open the door to a more positive direction, with the possibility of projects you have been working on nearing completion. This being so, it will provide the relief you've been seeking and reduce any tension or anxiety, and clear up any concerns.\n\nThis is also the time where you need to finalise old matters in favour of new ones, and revise all you have been doing that wasn't working for better results. Keep your mind on target to improve your situation and achieve the freedom you wanted so you can go after your personal interests. Get the things done that need doing, no procrastination, no excuses.\n\nConsider planning now, as you are likely to feel differently about your situation and your future, and may be viewing things from a different standpoint. You are in a period of change and will be realising that delays and patience were all necessary for you to arrive at this spot.\n\nBroaden your mind and begin to appreciate things in general, but don't allow any self-confidence and self-esteem or personal satisfaction to go to your head, compassion and understanding will still gain the best results. Any new direction will still need time to work out, and if anything has left your life, or has changed your plans during the month, know that things will adjust over time to your advantage.`,
    September: `This is the time to clear out what is really no longer needed in your life and environment. Clean up your act, your home, and make sure all plans are timely set for their individual delivery. This is like clearing out the wardrobe of all the clothes, shoes, and accessories that you have not needed for some time and may never need again. Even though there were things that were part of last month that brought conclusions to some matters, there are still aspects that need addressing so you can move forward.\n\nFrom now, any new direction and activities will take most of your time and energy. Much of what is happening has greater scope than what can be seen from your present view of your situation. There is no longer the need to be as determined as you have been, as much has been accomplished by your actions to date. Development of your inner strength has been the test of your character all during the year and should be one of your assets now.\n\nThis year has had a lot of new beginnings for you and this month may be a pivotal point where you discover what does and does not work. You may need to take care of your health, so book a checkup, you may need to just take some time out. In the course of your cleanup and forward movement, you may have to wait for others to get going, but do not do their work for them. Even though you are continuing with your activities and there are many things to do, September may bring interruptions that seem to be holding up some of your activities.\n\nDuring the month, should any interruptions or problems rise to the surface, use your initiative to manage solutions and do not try to solve everything yourself. Free yourself from past responsibilities and do not carelessly neglect any duties at hand. Any big plans are likely to be influenced by others to a large degree, so know what you want, understand what others are doing, hold to your position, and learn to be patient, making few demands other than what is needed for personal development and any business matters.`,
    October: `Of all the activity, opportunities and new directions that have crossed your path this year, October is a month you should have more respect for, so learn to pace yourself to limit any potential for mistakes. This is the time where you really need to look at any fine print in documents, be careful of your promises, and do not take anything for granted. Make sure you have all agreements in writing, and any arrangements you have are clear and concise.\n\nLike standing in a long supermarket line during a rush period, this is a 'waiting' month, so have your mind busy and in 'idea generation' or dreaming mode. Even though you will have many small matters to attend to, it may seem you are on the slow bus. There is not much you can do to speed things up, but you should be aware that what is going on is something you have to be consciously focused on.\n\nYou are possibly in an intellectual frame of mind and you may associate with like-minded people and interests where fine skills, music, radio, television or even of a spiritual nature are in the goings-on around you. All the aforesaid belong to those who work on a mental plane and all these are to your advantage now. You may be surprised who may pop up to benefit your direction.\n\nYou may be taken aback at what family or other people ask of you without consideration. Keep your thoughts to yourself as some things are better left unsaid. You should act with diplomacy and courtesy without becoming too involved with any one person or situation. However, you may make interesting friends or new associations, so go with the flow. Finish and clear up what is no longer necessary in your life and keep your eyes open and be aware of what is going on around you as you may find something coming right out of left field that you just didn't expect.`,
    November: `A sense of freedom or ability to get up and carry on again will come with November. Whether you socialise more, attend functions or spend time at festivals or sporting events, this month is for opening the windows and letting in the fresh air. Get out, go to the beach and picnic with good friends, or simply bushwalk, just recharge your batteries.\n\nThis year has had two purposes, first to redirect your mind and activities toward the future and to develop your potential and self for greater confidence and self-esteem in the midst of challenges and opposition; also to have realised that the past is over and you have become somewhat interested in new things and new people. You should realise this by now as you take time for more self-interests, and enjoy your accomplishments.\n\nThere may still be unfinished business to take care of, demanding your attention and strength of character, but otherwise this is an inspirational and creative month. It is a time for more freedom and pleasure and to put more energy into your personal interests. People play an interesting role in your life this month and there may be personal matters affecting your emotions, possibly brought about by an admiration of another. Old friends or relatives you have not seen for some time may get in touch. Start to look for things for Christmas, but don't be extravagant or go to extremes, emotionally or otherwise, and avoid any gossip about things that don't concern you, or you may end up bearing the brunt of it. Things said or done impulsively could upset the good the month offers. Enthusiasm and fun to enjoy yourself, your life, are the motive for this month.`,
    December: `December may seem different, as it's a practical period for you. This is the time to get down and work on things that need your attention, and that are your responsibility; at the same time, you should be pleased that many plans and agreements have been brought to a head and that the slow months of the past are beginning to show results.\n\nThere have been, and possibly still are, many uncertainties and challenges, and you should now be realising the results of your decisions, especially those concerning your associations with others. Any agreements provide a promise of progress, to show your plans are working even though a few details may not be to your liking and could raise your emotions, but all will turn out right as things are worked out with careful and determined management.\n\nDecember is the month to look forward and be in good spirits as Christmas approaches, but be mindful and practical as required, with responsibility. It is wise not to overindulge in any celebrations or you could come undone. Strangely enough, management on your part is needed this month, and business, social and general circumstances require it due to what has to be done, even with any expenses to be met. This is necessary as you are about to enter the next cycle at New Year. Looking back, the year has been good after all.`,
  },
  2: {
    January: `January seems to have a twofold feel about it. Part of you wants to enjoy the month and part of you feels like you are being slowed down by circumstances. This year you need to revalue your goals and ideals, but right now you may find you want to get on and do something, a hobby, or some other interest, that you may have neglected to do in the past. You might also feel the desire to get out and follow your heart, and this is fine, so plan and put some energy behind it even though you may not be able to get on with things fully in the present moment.\n\nThere is a feeling of sorts, you're unsure of how to go about something and this could cause you to overlook an important matter. If you feel like you're treading water and not getting anywhere fast, then this is where planning is helpful to keep a check on what is going on around you. If you're not aware of how to go about using your time and energy, then it would be good to take up some study or interest that will help you create more confidence and gain some enjoyment by feeling you're doing something meaningful. It is worth your while to take time out to be with those you hold close this month, sharing fun and social interests. Get-togethers may arise to make this happen, but maintain control and do not rush into anything with a carefree attitude. This is a good month to enjoy, or make new friends, and from there the possibility of an unexpected and happy event with others can surface where they may be of help to you.\n\nThe lesson of 'cooperation', which the year brings, begins slowly this month.`,
    February: `This is a more practical month and you may find you have to plan and structure your life more than you may want to, there is work to be done. Any ideas and plans you had thought about may highlight several details, and you should pay special attention, because any minor details missed could or will bring problems later on.\n\nAny physical or hands-on work should be interesting, including any contracts or agreements that should be carefully checked and well understood. Keep a positive attitude, as any small irritations from being impatient may cause you or others around you to make mistakes at your expense. Make sure you understand what others want, as well as what you desire.\n\nAny decisions should not be taken lightly and you could find yourself in a position where something pops up out of nowhere and you need to address that as quickly as possible. This is the month where you need to "do what needs to be done, when it needs to be done, whether you like it or not." Take care of your eating habits and keep your mind and eye on what is happening around you, even with friends and family.\n\nCourtesy, diplomacy and co-operation: make these attributes a part of the month's format. In this way you will create a basis for improved performance for your own good. Remember the old saying, "A spoon of honey is better than a spoon of vinegar", keep this in mind when dealing with others, be nice.`,
    March: `March is a relatively active month even though all year it will seem like you are locked in low gear and cannot really drive ahead. This is a time for new interests, new contacts and a practical period to keep things moving forward. It is possible something you didn't expect may cause you to rethink some of your best-laid plans, so be aware.\n\nThis month you will have a lot going on, so it would be wise as to whom you discuss sensitive or confidential matters with. The old saying "Loose lips sink ships" could be quite apt right now, this is also the month where time management is of the essence.\n\nIf any legal matters arise, time should be allocated to skilfully and carefully plan your options. Disregarding any plans you've made or should have made may cause delays. Be alert and resourceful in getting the results you desire. Discuss any necessary matters fully and understand where any opponent's opinions may be stemming from so you can counteract and overcome matters or arrive at a compromise.\n\nRemember, this year requires you to calmly respect all you come into contact with and treat everything with the attention it deserves, rather than to force issues in an attempt to win others over. Take some time out or join in with others in some enterprise, buy something new and make this a month of progress for yourself and for all those you associate with.`,
    April: `Responsibility and duty will be the key factors all month. You may be observed by others by how you handle what is required of you. Family, friends and any business or work-related matters will require that little extra from you. It will be noticed if you offer help and support and have an understanding of the needs of those you spend time with. In doing so, you will gain rewards and more harmonious relationships overall.\n\nPay attention and clear up any conditions that are no longer necessary, or that are not of use to you at the present time, otherwise this could leave you with problems not easily overcome where others are concerned. If you have not, or do not, cooperate with others and have no desire to bring about a better understanding with the desire for the good and rights of others, you will learn lessons you may not have wanted.\n\nSome of the matters in question may have to do with medical or legal accounts, as an example. Your character, what you want from life, and from others, is important, even more so than before. Make an effort to be kind and considerate.`,
    May: `During May, you will find you are in a mode of reflection and contemplation. This is the time where you seem to be standing and waiting, looking back over the past, figuring out what you've done, and maybe what you haven't. If there are issues that have not been addressed, then do not put things off any longer.\n\nIt is more important than you may realise to take time out to rest and relax and to quietly think things through, maintaining full control of your moods and feelings. Even if you desire help and assistance from others for your future progress, do not try to look too far ahead at this time. Keep things to yourself as a safeguard, even if money is where your problems are stemming from. This is not the time for personal demands on others. Better results will be gained by showing patience and inner strength.\n\nWhen you show these qualities, inspiration will begin to fill your mind, clear up any pending situations and this will give you a new understanding of what is required of you. Regardless of your beliefs, review your actions. Ask yourself how fair-minded and understanding of others you have been recently. Be reasonable and help will come your way.\n\nThis will turn out to be an important and a really happy month if you play by the governing rules and you apply common sense, this includes how you manage social interaction and activities.`,
    June: `Money management is a key issue this month. Do not overindulge or be extravagant as you may find more expenses than you may have anticipated could call on you for your immediate attention and this will annoy you. Your activities will be gaining headway and you will feel stronger and more able to take care of any business and general matters. It is possible to make improvements now and you should begin to feel more peace of mind through activities planned and undertaken with the advice and help of friends, acquaintances or associates.\n\nIt is up to you this month to be alert, think clearly and move forward with what you want or have planned to do. At all times, get good advice from those in the know and who have had experience where applicable to your needs. Supposition is the mother of all mistakes.`,
    July: `July is a cleanup month where you will need to make time to tidy up matters that are no longer needed, or are bogging you down. You may have the feeling and a realization that an old attachment, involvement or relationship is no longer part of your life and that your patience and cooperation in this regard are no longer needed.\n\nIf you are taking these experiences calmly and with full realisation that you have done your best, then when this month is over you should be able to move forward with self-confidence and a sense of relief. Get out and find more time for pleasure and personal activities, but be careful of any financial outlay this month as it is a time for completions and being conservative where money is concerned.\n\nDuring the month, try to be kind and compassionate, allowing the past its right to go in another direction, as well as maintaining your right to move forward soon. Up to this time, efforts to get results from others may have only been accomplished through tactful and diplomatic means, patience, and by considering the needs of others. Self-interest only, in any relationship or a business or personal matter, will mean opposition and delay, now or later, based on your activities or whims.\n\nFrom now on, as this month completes, you will be freer to go ahead on your own. Remember, cooperation is still the key this year, so maintain a good and understanding attitude, and think big about the future, but be patient for now and your rewards will come.`,
    August: `August provides a green light for action. If you have projects that seemed to stall, now is the time for you to act. The year is about slow and steady growth and you will have to keep in mind to monitor anything that may raise your stress levels. This is an evolving year, and although the month is all about making moves, rushing matters can bring lessons.\n\nGradually, a new idea will be formed which will turn your attention to the future and to what you really want to do. As the month passes, you are likely to become aware of a new state of mind regarding yourself and what you have been contemplating that you want from life. This may be about some form of self-evaluation and from deep thinking, perhaps coming as a surprise, something you may not have experienced before.\n\nHowever, give things time, for even with many adjustments and gentle improvements made during the past months, small annoyances can come up in financial affairs and any personal relationships you have involvement with. Discipline your thinking and refuse to act in any way that will force issues, especially about the past, as this may bring regrets. In fact, this is another time when it is wise to watch your temperament and to be careful of what you say.\n\nThose close to you may be having problems and might call for your help and understanding. This may not be an unexpected matter, but don't get hooked up in other peoples' problems. A new association may bring an opportunity for you, so keep on keeping on, and be a part of the growing interest this month offers. Keep your plans on target.`,
    September: `In some way, this month is the pinnacle or turning point of the year. The overall purpose of this year has been to show you the value of patience under pressure. Your purpose is to understand how results can be achieved through cooperation and tactful approaches in all your dealings, especially to do with money and personal issues that give rise to stress when not managed carefully and prudently.\n\nHowever, if you have not been on the ball with any dealings and not double-checked any fine print, then you may find yourself having to deal with matters that come up right out of the blue, that you really didn't expect or want. It is so important that any problematic matters are taken care of. Do not procrastinate or things will intensify.\n\nThis month is where having a positive train of thought will mix well with your activities. The changes the year has brought will lead to decisions about yourself and what you are doing. The progress and results thus far depend a great deal on your character. By looking at what you don't have, any good you have achieved may slide, especially if you're too sensitive, resentful and self-conscious.\n\nThe need for patience will start to lessen this month and you can begin to look forward to what you want at last. One final point, do not become involved with anything dangerous without the necessary due diligence as this could be a no-mercy month if you are foolhardy.`,
    October: `Thank goodness you've finally reached October. After the past months, feeling you were just treading water, finally you want to get up and go. The lights are green and you have reason to want to live it up a little.\n\nThe last few months you should have established a relationship between yourself and those you are working with, or who are part of your present situation. It's time to think about what you want to do for more personal results. It would be good to consider a change of routine, take a closer look at ideas that lead toward new projects, possibly different from what you have been doing. This kind of activity will begin to direct your plans, more so for the future than now. Trust your gut feeling about what is ahead and carefully consider all options available.\n\nHowever, keep watch over your emotions as you are prone to being overly sensitive where others are concerned and you need self-control right now. Socialising and such activities will attract your attention and may take some of your time. It may be a good thing to attend any seminars or lectures, and to take up some sort of study, maybe spend some time appreciating the outdoors more, stimulating a desire for a better means of personal expression of your qualities.\n\nYour home environment and living conditions may need a little attention. Personal matters of an emotional nature could make this month very pleasant. Even though you have had many details to take care of this year and you could be feeling a little weary, continue to pay attention to your health. However, maintain any expansion of your horizons from where you are and add an activity to each day this month.`,
    November: `November is here, and the word for this month is 'plan'. The best you can do this month is get down to work, face facts of what must be done and get on with it so you can gain better results for a more secure future. Next year is looming up, and for you to move forward, you must be willing to apply yourself to what 'has to be done' even though you may not want to. Approach anything you are doing with a clear understanding and with a practical attitude. Once again, "do what needs to be done, when it needs to be done whether you like it or not!"\n\nThe more structure you have with what you want to do, and where you want to go, will gain the results you're seeking. If you have no plan or expectations, anticipate having another year of going nowhere fast and you won't want that. Turn the ideas of last month into reality and work toward tangible results, setting the framework and clearing the way for more freedom with any plans you have for next year.\n\nAll sorts of details must be addressed for any work that needs doing, perhaps more than you expect, but this is a priority if any order is to be established. Study ways and means to budget more wisely to get the results you want. However, don't rush, just get the work done. This can be a satisfying month on the whole due to your efforts and the people you associate with. Think through plans with common sense, especially in regard to any important paperwork, contracts or agreements, and where legal matters are involved.\n\nPay attention to your health, especially your digestive system; maintain control over your emotions and don't allow any resentment or worry over challenging matters. In this way, the road ahead and your future activities will develop beneficially, be in control, rather than be controlled.`,
    December: `December will bring increased activity. This final month of the year will be enjoyable if you make the effort to have some fun. Prepare for lots of events, it is Christmas after all, and you may plan a holiday or get together with friends. This is the time to recharge the batteries, and have a little excitement in your life. There will be many people on your scene and you will have the freedom and confidence to do as you will. Exciting and unexpected events, new contacts and friends related to old friendships may bring some changes to your plans or at least provide food for thought.\n\nYou may feel the desire to do more with your abilities or talents or further develop them, and this is a positive move. It would be a waste if you did nothing but 'wish' for things to improve, but not put any effort into doing so, so apply action to your ideas. Be more independent this month but don't become pushy with those in your circles.\n\nRemove yourself from any arguments or quarrels that arise from challenges in your daily routines. You may find family or work and business associates asking for your time and help, so manage your time sensibly or your schedules will become frayed and delays will occur. Reflect over the past months this year as much more is required of you soon and some of your ideas and inspirations you have thought about can be put to good use as the New Year kicks in.`,
  },
  3: {
    January: `Welcome to the New Year. The month will kick off with you feeling you want to get out there and jump in. You may be full of inspiration and want to be proactive this month, but you must be practical about it. Before you begin, get a plan in place, with short- and long-term goals, so you know what needs to be achieved each day, week and month to stay on target, as there are many things to attend to, and you don't want to mess up.\n\nWhat is best for you is to concentrate your attention on your present challenges in order to gain better management and a better order of things as they presently stand. Don't let others cause you grief by raising problems for you to attend to, or allow them to derail your objectives for their own personal gain.\n\nIf you get on with the job now, and are self-sufficient and determined, and do not argue or act emotionally, you can create conditions that will be of great benefit to your future. Look underneath the surface of things and find out what is best for all concerned, and then act on it in a sensible manner. This is a potentially testing month where things may pop up out of the blue if you are not aware of what is going on. Gear up and be prepared for an exciting year, you never know what surprises are waiting out there for you.`,
    February: `This is an important month, especially now that Christmas is behind you. You may want to start and make progress, to just get rolling with your plans and projects, that's fine, but do so strategically. Any inclination to act impulsively must be watched out for, this is where the unexpected, mistakes and oversights which may bring grief can happen. Whether it's your fault or due to others, you may just end up wearing it. Slow down, even though the pace is high, and take care of the practicalities as has been mentioned, haste makes waste!\n\nWhat you plan and hope for may not work as you had hoped. This is a good time to make changes for your advancement and direction. Base your plans on definite guidelines, express yourself well with what you want to do and where you see things going. Do not enter into arguments, but engage in a more organized manner with meetings and discussions.\n\nThis is the month about jumping in and not just talking about it. Do not talk out of turn, or to the wrong people, even if you feel you can trust them, it may bite you in the butt. In fact, all this year, take care of what you say and who you say it to. It may be twisted around on you and seen as gossip. The right course for your actions is to keep busy and meet all surprises with resourcefulness and versatility.`,
    March: `March is the month where you have to monitor and take care of yourself and perhaps family or loved ones within your circle. If there are health issues to be addressed, do not put them off. Get the medical appointments or tests done, so you can put your mind at ease or deal with whatever is thrown your way.\n\nWith all of the activity and new ideas of last month, it is now necessary to give time to getting everything organized and in its right place. This is essential on all levels of work and even at home, especially if you have family to consider, and do make sure you tend to your family and/or personal relationship needs. This also involves your place of work and any responsibilities that may be there for you to manage.\n\n"Communication" is your key word for the month. Talk things over with others, and if there are any misunderstandings, sort them out and improve things for all. People need to know where they stand with you, and vice versa, you need to know where you stand with them too, and this can relieve any potential problems or stressful situations for all.\n\nIt's possible there may be personal matters brought to a head this month. If your plans involve, or will affect, others, have respect for any implications you may create by your actions. The way for progress is here but you may not see it early during this month. Potentially you could meet someone, though, that might play to your emotions and you should be careful here if you are already in a relationship. This is also a time to watch your cash flow, and keep up to date with any accounts or just plain money management. Pay any obligations, do any work, home or yard repairs, and even address your wardrobe, you'll feel better for it.`,
    April: `Now is the time to take stock of your situation and act accordingly. You may second-guess yourself and need to analyze what you're doing, where you are going, and how you're going to do it all. Should you take things for granted, you may learn a few lessons this month, so be on the alert and don't become self-centered or self-indulgent, even if your feelings are low.\n\nThis is the time when you need to exercise self-control, and even tolerance, on your part. You may feel that others are taking advantage of you and the need for dignity is present, so do not buy into unhelpful arguments and start to blame problems on others brought about by your own personal decisions. Avoid any self-indulgence or excessive drinking.\n\nOn the upside, there are lovely surprises for you this month, things to be gained through inner poise and understanding and a belief in what you're doing in life, especially within yourself. Keep a lower profile at this time, think quietly and carefully.\n\nMaintain control of your emotions, even though they will probably be driving you. If and when you have depressing thoughts, they will bring negative results and cause health problems. Nothing is gained by forcing any issues, so slow down, think and reflect on what you want in life, and aim for it. This is a time for thinking and improving your inner relationship with yourself. If you feel the need to learn something new, or something that could help you, make the effort to get on with it and make it happen.`,
    May: `This is a month where you may feel you just want to get out there and get on with things. Last month saw you taking a more quiet approach to matters, contemplating where and how you were going in life. As a direct result of all the quiet thoughts and observations of last month, you can direct matters toward new directions and make improvements now. Your financial arrangements may be on the table at this time, with a need to buy or sell items, or change directions within your business activities that may make good monetary sense for you. Be sure you read all the fine print when it comes to any legal documents. Perform due diligence, use good judgment and have all your facts straight.\n\nYour personal health is also under the spotlight at this time. Make sure you're getting enough sleep and exercise, as well as eating wisely, and not just comfort foods. Choose carefully whom you associate with. Invite people into your life that uplift you, rather than associating with those that bring you down. This is not the time to be emotional or overconfident. Even though this is an optimistic year, if there is a lack of self-control or you take an unwise direction, you could lose your way this month, or get on the wrong track and spend more money than you should.`,
    June: `Now, June may be a month of surprises. The month is destined to bring things to a head if you have not attended to all that needed doing. This is a time where something or someone may just catch you off guard and you'll have to deal with the fallout. There may be other consequences that create an effort for you, but deal with it, or the cost to you will escalate.\n\nUp to now you may have made an effort to do what you wanted, but without the full satisfaction you were looking for, there may be some uncertainty. But it's here you will realize that you are at the end of some work, task, or plan and find this ending of sorts a release in some way, but an improvement in the end.\n\nProperty may well be a part of something you have to consider this month. This may or may not be a welcoming part of your financial calculations, so make sure all is in place legally, or you will wear it. It may be best to let go of things you no longer need, or they may bring you problems in the end. However, it may be a few months before any final stages are reached, perhaps September or October. A feeling of relief may arise over an emotional matter, the result and realization of what you have accomplished in the first few months of this year could be at hand. Just treat this month with the respect it deserves as it can bring wonderful outcomes you'll be grateful for.`,
    July: `July is the month where action is the key word. It's all about getting mentally and physically creative and applying your skills to override any challenges or obstacles that you believe are holding you back.\n\nIf you feel that life and circumstances seem to be leading you into a new field, be clear in your mind about the direction and be smart about the role you play where other people are concerned, don't take on their issues, it's their load, not yours.\n\nThe right thing for you to do now is to begin using your imagination. It's more potent than you realize and it will affect your future and open a new path to follow even though it is not something that will be accomplished quickly. All your circumstances are working you toward better things, and if you keep your eyes and ears open, believe in yourself and the future being a better place, you will sense this and know what to do at the right time.\n\nSelf-improvement is necessary, think about courses, hobbies and learning new skills that will help you. Keep a promising attitude and have a constructive outlet for your energy and enthusiasm, and you will develop. However, any self-pity will be your undoing, put your effort into everything you do. If you're friendly and have something to give to make others happy, even a genuine smile, this will make a difference. Interesting contacts will come from what you do now.`,
    August: `August is a time where you need to be aware of everything. You will find there are a great deal more 'minor tasks' to do this month, and you must take care of details with your eyes wide open and don't take things for granted. There seems to be a lot of things brought to your attention, dealing with people, problems, paperwork, someone's health, someone's actions that are, or may be, affecting you. If you're driving, do all the necessary checks. If someone else is driving, make sure they are well rested before you get underway. Whatever it is, you have to ensure you do not overlook any small matter that could cause an outcome you don't want.\n\nYou are likely to be involved in the affairs of others in a way you cannot help, patience is necessary and beneficial in the long run. Be careful of how you conduct yourself at this time, it could just bounce back at you and cost you money if this area has not been addressed. Give things time and you will find the way to set yourself free from some of the responsibility that has been part of the previous months. A change may occur in your environment, again, based on circumstances.\n\nThe preceding alerts and warnings are for those who need to hear what is being said about what could happen if experience, listening and looking are put aside. However, all is not doom and gloom. Pleasant happenings through friends will make the month palatable and help can be gained from them if needed.\n\nAttend to all matters with a good attitude and at all times be pleasant and cooperative as best you can, but don't tolerate ignorance or arrogance from others. This is important especially when things seem to pop up out of thin air catching you off guard, your responses rather than your reactions will help define your character, and the rewards you may receive for conforming to the month's requirements.`,
    September: `September will feel like a breath of fresh air as it's a time to plan for the future and to do the things you have wanted to do all year concerning opportunities and desires. An idea or plan you have had can now be accomplished. This may come about quickly through friends and previous avenues suddenly opening up. Plans relative to property, work and future matters should now have an opportunity to go ahead. You might find that you may have to drop or change tack on some projects as you may have found a different or better way to put your ideas into action, so having the right mental attitude and optimism are vital for you to see the bigger picture.\n\nSeptember is also a month where a new relationship shows possibilities for you. Keeping your emotions in a positive frame and showing stability and forward thinking will encourage this, should this be your intention or desire. Do what you think is right for yourself and do not waste time with people who seem to bring you down or hold you back from your dreams. Seek any personal or business expertise as necessary, and always check the legal ramifications, and don't rely on others to do this for you, as you may end up bearing the brunt of it if things go wrong. Avoid any negative thinking or blaming others, keep pushing forward, no matter what.`,
    October: `This month requires your attention to manage anything practical and therefore planning jobs is an excellent way of starting the month off on the right footing. You may have to reorganize some of the things you thought you could get done due to the change in circumstances which have now become important.\n\nThere is a fair amount of responsibility on your shoulders now to manage, and take care of any promises or agreements that you have made. It will affect you if you dismiss them, or become self-centered this month. Take a firm stance and make sure you control matters with well-thought-out judgment and common sense, checking all documentation is a must.\n\nThis is the time to take care of your health, as you may have had a fair amount of activity last month and some matters could have had an effect on your stress levels. So, take care to have a healthy eating plan, reasonable exercise and sprinkle the days with periods of rest and relaxation. This is the time you must pace yourself, even though there is a lot going on.\n\nThe full measure of the month is to do with work and planning. This may be bothersome, depending on what you may otherwise have had plans for, but if you act sensibly now, and get on with things that need doing rather than what you want to do, then next month opens the doors for more fun and activity to suit your needs.`,
    November: `Throughout the month, you may feel you just want to get away or have a break or a change of scenery for a while. Perhaps you may decide to take a trip or vacation to recharge the batteries and get your head in a clear space for a while, then if an opportunity occurs, take it. If you're clever, you could combine any business with pleasure to make a trip worthwhile.\n\nThis is an eventful month so make sure all is fine and running smoothly, especially if you take off for a while from the helm of your projects. This is an active time for you, so make sure you pace yourself, so you can fit everyone and everything in with your activities.\n\nNovember is a great time to reconnect, take time out with those who you get on well with, i.e. your partner, friends and relatives. Socialize with those who contribute to your work, or any projects that affect you and them. These activities will give you a new outlook on life as people around you will remember any words of praise and appreciate your presence.\n\nCareer or business matters should show improvement in an acceptable way through your resourcefulness and progressive attitude. This may be brought about by the responses from those around you, so do not sit and wait, get going, and move through the month as a window of opportunity is present for you to take advantage of.`,
    December: `December will be a very busy, yet happy time for you, it will be full of family, friends and social times. You might find yourself getting involved with others to help and do things for them above what you would usually do, so you'll possibly have a lot more responsibility on your shoulders but at least you will enjoy it. Do everything with a fun and harmonious attitude, and you will benefit from this, as it's the time of year most have looked forward to, where good deeds get recognized and rewarded.\n\nThis has been a 'get up and go' kind of year, allowing you to express yourself more, meeting new people and channeling new and creative ideas. It has been a breath of fresh air allowing you a look at alternative paths, but soon you will be heading toward a more progressive and work-oriented year where you can put any ideas and dreams into more lasting results.\n\nThe accumulated variety of things and conditions you have gathered thus far will have established much by now. This is the time to tidy up any loose ends that may have dragged over the months, so as you go into the New Year, you'll have a clean slate.\n\nDon't be demanding of others, but offer a little compassion and consideration where necessary, for if you are self-centered at this time, and begrudge helping out, misery will follow you around. Next year opens with a more serious aspect, so this will force you to manage your own affairs and to give you the opportunity to show what you really can do.`,
  },
  4: {
    January: `As the year opens, you may be thinking about, or wanting to do, a number of things, but at the same time you're likely to be unsure about how to approach them, and the way to go about getting the results you seek. However, what you decide will have a marked effect on the rest of the year, although you may not fully realize this straight away.

All year, look carefully at everything that crosses your path, as this is a year where luck can knock on your door depending on how much work and effort you put in. For the moment, any new ideas you dream up or come across may be noted in your diary and left to simmer, as these may prove to be more interesting as the year progresses.

You will begin to realise there is a desire to get things in order for a more settled environment, but due to the many things presently going on, or from some work you have associated with others, you may feel you are treading a lot of water this month. There is the likelihood you will have spurts of enthusiasm and lose it again, but as the month passes, you will strike a balance between what you can, and what you cannot do.

You may be uncertain about where you are, or feel that you're under a different set of conditions for the time being, but by month's end, or the beginning of February, you will see things more clearly. It could be that you want to be free of something, get away from someone, or from a situation, in order to give you the chance to do what you feel you need to do according to any plans you might have idealized for this year.

It might take a little time before you can start to really get things worked out, and so a trip for a change of scenery and social activities will brighten your month. As a note to keep in mind, this year is more serious in many ways than last year and if you do not make plans and work toward their completion by year's end, you may find that you have handed the reins of your journey this year over to 'circumstance', which will act on your behalf, and this may not be to your liking. Get on with your plans and you'll be surprised how much progress you'll make.`,
    February: `This will be quite a busy month because of the added responsibilities you now have and there is a lot to contend with. Now is the time to get down to more constructive work and to a schedule and routine which is part of your year's activities. There is work to be done, and there will be demands on your patience, what you can do, and just how you are to go about it, with respect also to any finer points that need to be addressed.

You will have obligations to meet that you cannot sidestep and a lot of work is needed to accomplish inside and outside your home, place of work, or where you spend much of your daily activities. It may seem to you that others are asking too much of your time and possibly taking advantage of you, and this is probably true, but these difficulties can be adjusted through talking things over, facing facts, and placing part of the burden where it rightfully belongs. Be as helpful as you can and maintain a good attitude to harmonize situations, this will save you from attracting problems and losing friendships.

It is not likely that you will get too much inspiration in your day-to-day activities, but there are many enjoyable things to be experienced during the year, and these will come through your willingness to do the work and to meet the objectives as they cross your path.

Family matters will come to the fore, even your extended family, and you must take care not to be burdened with so much that you are taken advantage of, otherwise problems may present themselves. Even though you are willing to help to some degree, take care to avoid any resentment that may arise so as to prevent arguments which won't do anyone any good. Look after your personal family, their health and associated financial matters, i.e. do not let small illnesses or troublesome conditions go unattended.`,
    March: `March is important, as so much depends on whether you make a real effort to understand what is going on and how you are affected by the events that come with this month. You will realize a problem, partly your own and partly from another person or your associates. Health matters and finances may enter in, and it is wise to take everything quietly, even though you will be kept very busy. Time out and thinking will be very helpful.

It is advisable to say very little and to get away now and then to rest, relax, read, or study. In this way, and through taking time out in solitude where you can think more deeply, you will work things out as mentioned above, but being moody and difficult could upset the apple cart of any success and happiness you may be seeking for months to come. There are obligations you will have to address, and so do not refuse to meet your responsibilities under these present conditions. Allow others the right to their ideas, as you do yours, and be more understanding of the bigger picture.

Do not get into any arguments about anything that you have not thoroughly checked out, as mistakes you make now will have repercussions from misunderstandings. Take time to think clearly and do some self-talk, and have a little trust that your plans can work out better than you thought they might, even though something might be irritating you at this time.

You might feel like quitting something now, and in many respects you are free to do what you want. However, a lot can be accomplished in spite of annoying problems if you go ahead with self-control, skill, and due care. The matters of relatives may call for your attention, but don't let things get out of hand, and do remember to take some time out for yourself for a little fun and inspiration to help you meet your personal needs.

All in all, March may be a challenging month if you do not pay attention to what is going on or become self-obsessed where it is not warranted. Lessons will be learned or your fingers burned if you think only of yourself. Otherwise the month can have some wonderful attributes if you are caring and considerate about the feelings and actions of others. Take care.`,
    April: `You will feel more able to get on with things this month and work on plans which are necessary to get the results and money you need. You should feel happier too, or at least be conscious of the release of the mental pressure buildup from last month and find the way to manage and/or arrange your financial affairs for the time being.

This is a good time to sell or trade, to put your mind to work on getting the things done which will put all your business and personal affairs on a better basis for management and your security. There may be contracts or agreements to sign and any legal matters should be well understood. Due diligence is required concerning any legal matters or agreements.

The path ahead may not be perfectly clear yet, and there could be problems about getting things done. Analyze everything carefully, keep a clear head, and be prepared for surprises or unexpected things that will demand your total focus, good management, and control. This is not the time to trust to luck or chance, as there is likely to be a sneaky undercurrent of opposition or delay and this will require your very best to manage.

All month, really evaluate all you do, be efficient, and employ good common sense. Some things may not yet be fully accomplished, but your advancement should be apparent. The law governing cause and effect is present now, so treat this month's activities with the respect it deserves.`,
    May: `Plans, dealings and outcomes should all come to a head this month, in addition to you reaching conclusions about finishing something. This may be a goal or some work or undertaking you have been involved with over the past few months and will now bring a natural result. From this, a decision to take up a new direction or way of living may form, regarding your personal work and home life. These things are likely to influence your thinking and be the cause of changes to your future.

You may have to push a little to accomplish what you want and you could be conscious that some activity is not going along as rapidly as you'd like. But remember, this is a year demanding that you apply yourself with routines and effort, and to be patient. It may be that some previous arrangement needs to be cleared up before anything new can get underway.

Finish what is at hand and keep as cheerful as you can. Try to help others, be generous, helpful and keep your chin up. It will be to your advantage to mingle or spend time with others to get plans accomplished, but realize that a lot is shaping up even though the way is not overly easy for the time being. Get things done now so you will be able to go ahead next month. An end to an old association may happen, and friends or relatives may go their own way.`,
    June: `During June, things will rise to the surface and you will be busy due to the decisions and actions of the last two months. It will be necessary for you to look well ahead and to be determined, and definite, about what you want, and what you are going to do. The decision you are making now seems to be rather personal and you need to take care to make the right choices and do the correct things.

Get your facts and values together and do not become carried away by big ideas unless you understand them and have estimated your ability to carry them through. This is a time to look to the future in a very definite way. By now you should have picked up loose ends and adjusted situations that have been holding you back or were incomplete.

From now on you will be moving forward with the practical plans you have made for more security and the general improvement of your lifestyle. Try to keep the reins of all your dealings in your own hands as much as possible in a businesslike and meaningful way.

Do not force issues without having done due diligence, but move ahead with sure-footed determination, so that you bring about the order that is necessary to place a lasting foundation that this year offers.

Your economic conditions may be slow and there could be a demand for your attention to a possible family crisis of sorts which will bring about or represent change. The whole month should bring a variety of experiences and so you should be on guard at all times and do not rush anything, as now is not the time for that. You can organize your affairs toward a good end if you keep on the job and attend to your private affairs wisely.`,
    July: `Even though you have been busy doing a multitude of little things, you seem to be waiting on circumstances to change, and on what others may be doing. There is need for a great deal of tact, diplomacy and initiative required from you this month, and if others seem to oppose you, or you feel a little out of sorts or pushed aside, don't get hung up on such matters, for time is still needed for you to get projects underway and for results to become apparent. Patience and attention to every detail is the key to this month's success.

Older people, and even your relatives, need understanding on your part. Do not try to hurry anything but do engage in quiet talks with those concerned, for in this way you will gain a great deal of understanding and awareness you may not have been privy to before, then you will receive all the help you need.

You may break association with someone within your circle, however, there will be several interactions with others and potentially new friends to make. You will get a lot out of any outings or parties and may even find children or young people bring pleasure and some inspiration in a thought-provoking way.

By the time the bulk of the month has passed, you should have control of your endeavors, even though you may not realize just how much at first. This month could be a turning point, but, as with all things, it will only be so if you have made a concerted effort and not just drifted along life's path. If you have wasted time, circumstances could bear down on you and force you to cooperate with others, and this will come without gain for your future that would otherwise be present.

This is a very powerful year of change for you and it is full of possibilities (although not easy), and you can enjoy the changes if you take a wholesome and positive attitude toward your work, your responsibilities, and the needs of those around you. Be willing to do what is necessary to help others and be prepared for the unexpected this month!`,
    August: `This is likely to be a very busy month. It is not as practical and hands-on as the previous months, for many things should by now be accomplished. In fact, August is the best month of the year to take a vacation if you are going to have one. There are still many practical responsibilities on your shoulders and you will still seem to have many details to attend to for others as well as for yourself, but these are not really serious.

Try to get a little fun out of life at this time. Even though your business matters and any contracts, agreements or considerations may be moving slowly, you should look for the inspiration that will uplift you. Money should have been made from your efforts up to now, and it may even have come easier than you expected. All work and no play makes for a sad existence, so be careful about your spending habits but do have some time out for yourself and get a little enjoyment from the month.

There is a release of some sort during August to give you a feeling of happiness and something to cheer about. You may take a trip or at least make new friends and meet people who will mean a lot to you in your future. It is time for you to start working on new and fresh ideas, even of a creative or artistic nature, to add color and spice to your practical work.

Being able to express yourself now by being out and about, communicating and the development of new concepts and projects are the right things for you to be getting involved in during the month. However, due to previous pressures being relaxed, do not socialize so much, or become too free that you may talk out of turn, as things could backfire on you.`,
    September: `September is another month where you will have to get down and get on with tasks or the work at hand. It is likely your affairs will all be of a practical nature and will require good management and being purposeful with a direction in mind. Property, business, family and health matters may all come to the surface, but your moves and your work to complete a possible collection of duties will all bring a great deal of satisfaction and improvement with present conditions.

You might be surprised to find that you feel somewhat alone, or out of sorts, and your emotions may be a little sensitive, but this is not really the case. You have only made changes and dealt with things that have come to a head or crossed your path, so refuse to let anything get you down for too long.

Look back at what you have accomplished and be thankful. Give yourself time to adjust to the new arrangements and take a little time out too, for the sake of your health. Eating properly is quite important now as your digestive tract is the seat of your emotions and by keeping a healthy diet you will aid yourself through September and keep you energized.

Although you may be working fairly hard, keep your rest periods up, for you have been busy all year. Many things have now been accomplished, and even so, there may still be problems because you are at a crucial point in the year, and no matter what, you must carry on with your plans.

Important: Your efforts have been taxed both physically and emotionally thus far this year, but do not be surprised if you have to make a major decision or change your direction due to any unexpected event that may still pop up and call for your attention to manage and even support others, as well as yourself. Next month offers a release of some pressure, so buckle down and do what needs to be done as matters arise.`,
    October: `This is a different and interesting month. It brings events and new interests, new work, and people, all because of the changes and happenings that come up during the month.

Old matters will still prove to be interesting, even though you are in a new phase of life, as the past will start to be mixed with the future. Feel pleased about the activity and the many interesting experiences you have been through, and even so, you will still have more than one activity going on this month, but remember, this is still 'your' practical and sensible year so don't let up on your responsibilities.

Evaluate all you are doing, in your endeavors, and add a little bit of fun and adventure in, even though you still have a lot of responsibility present. Stand up to and address any unexpected matter that comes to your attention as it may test your resourcefulness and versatility, much will depend on you and your own efforts.

Attend to all matters and activities where others are concerned and do not be too hasty or impulsive even though you may feel you can really get moving right now. This is only the beginning of what is to come and is likely the first introduction to the activities you will encounter next year.

Some of the interests of the present may not be lasting, and there is still much to think through. You are not going to be as restricted as you have been, as the coming months reveal their direction, so look ahead and start thinking of what you will soon be able to do, but still refrain from any arguments and hasty decisions, as these will cause problems.`,
    November: `During November and December, more responsibilities will be loaded on your shoulders and must be managed well. You may feel a little tired and restless, and maybe uncertain about some of your plans.

This is irrespective of your affairs presently running according to plan, but someone or some situation may seem to have become a problem and this will bother you. This month's theme is again about you having to take responsibility for your actions and to provide help where you can for others.

The sensible thing to do is to take things as they come, and keep opinions to oneself, especially concerning relatives or family differences. The need for money is present, possibly because of obligations in your home and business affairs. However, meet your responsibilities as they arise and you will find things easier than you had anticipated.

Worry or anger is the wrong approach, about things or people. You may have to make a decision about someone, or a plan you have under wraps, it may be wise to keep it to yourself for a while yet. Do not be disheartened or poised to give up if the way ahead for you does not open up all at once. There are many pleasant things to be happy about, concerning your home and family, so be a good sport in all you do.

You are still making adjustments to activities you have not been used to, just keep things moving. Some of the work on hand and activities of the present will work out more definitely next year. This year you had to make decisions from all that has eventuated and the outcomes from this will set the pattern for next year.`,
    December: `In many ways, you can be glad that December has arrived and you can look forward to a quiet Christmas. Even though you seem to be the one who must be there to help and look after others, this is not your full responsibility anymore, and it is best not to become too involved with Christmas planning or the festive season, especially if you do not feel up to it.

It is possible money may be a little short this month, and a slight feeling of embarrassment may be experienced because of what others are doing, but some of this may be because of your own actions or thoughts, rather than reality. All month, keep composed and discard any trivial worries as these concerns will soon pass.

December may begin at a slow pace, but it will be fine in the end if you are patient enough to let others help and not try to do too much yourself. Your whole life is now on a better basis, and this will gradually show itself as you move into next year.

To talk too much is to waste energy. Give yourself a nice peaceful Christmas. Let life show you the pleasant rewards it can bring you if you are calm, patient and do not ask for too much. Next year will be a busy one too, but will give you more freedom based on the foundations you built this year.

You will leave this year with a memory of how it has changed your life and the lives of those close to you, and of some who came into your world because of the events now past. If you have worked hard, been sensible and have not avoided doing your bit where and when called for, this should have been rewarding to some degree. Laziness or escaping your responsibilities this year will leave you with regrets. If you have read this month's forecast from an earlier month in the year, take heed of what is being said here!`,
  },
  5: {
    January: `Some of your responsibilities from last year are still around and adjustments in your home are part of this month's activities. You should be willing to accept accountability for your own actions, and talk things over with others for the good of all concerned. Any plan you may have set up should be progressing, and if it's not of your making, it will come through what others do; changes are in the air.

All during the year, time and again, you will meet difficulties or conditions that will need to be carefully thought through because of the pressure of changes required of you, but certainly for your improvement. You may not fully realize what this is until later, but you may sense something because of what others are saying and doing. This is not the time to get into any arguments, but just keep plugging away, even if you feel you are under pressure to do so.

Health matters could be brought to your attention concerning others, and you may feel you have more responsibilities than you'd like. But by the time this year is over, you will realize that big changes have taken place for more freedom and progress. Be sympathetic and a little patient now, as the needs of others arise this month, and give of yourself where you can, but don't allow yourself to be used by people.`,
    February: `There is likely a fair amount for you to think about this month and nothing will be gained by putting pressure on anyone or forcing issues through too much talking, this is important. Instead, make time for some quiet reflection and deliberation. Start to think about sorting matters in regard to your future. Use your head this month, plan and work on the changes that are taking up your time. If you become in any way confused, take time out to think, this will help your progress.

You may have feelings there is a deeper matter going on and you may find yourself in the wrong situation or limited with your finances, as an example. Just guard your position and be thankful you are over some of the duties and responsibilities required of you last month.

Find time to rest and take a little more care of your health, and be mindful of what your diet is like. Any worries will not help you, and by next month things should look up for you. However, any lack of self-control, temper and arguments may only bring you mistakes and delays, slowing down any good the year is trying to bring you. This is important right now. Think things through to logical conclusions and do not allow yourself to become emotionally distracted, and only then will this be a good month.`,
    March: `There is need for you to make good judgment calls and to manage well in all you do this month. Something requires or offers a change, perhaps in your home or material environment, or possibly more for self-development. If you have not realized this before, you will now, and now is the time to plan for action and for more personal opportunity. Meet any opposition with genuine consideration, even though there may be some confusion. If you do not see the way ahead clearly, do something, especially when it comes to repeating challenges or mistakes from last year.

Find a way to do what you know you have to get done, or at least give things your best effort, but don't let matters simply drift on. You will be able to gain assistance from others if you are not lax in your approach, and you will be able to make contacts with those in positions of authority who have an influence that may be able to provide what you are looking for.

Your finances should improve this month, but you should be working toward that anyway, and any planning for better things through personal drive and ambition will support this greatly. If you cannot make radical changes and get full results now, do not make this a hurdle you feel you cannot jump over, for there are things to be brought to a head in either April or May before you can feel or see the new way clearly.`,
    April: `Future conditions will depend on how you get on with others this month and your presence will be better received if you are there to offer help and assistance rather than to seek support for yourself.

Others might become a little difficult but do not be too judgmental, use tact instead. Try to see things in a helpful light and look at both sides of any situation to gain the best results. You may still feel some confusion and things may be disturbing because of the realization that old conditions are no longer satisfactory and must be done with. The time is right to bring matters that need attention to a head now, so take a stand, for it is possible to make an adjustment, within your mind at least, over practical matters.

Though you may feel a little disturbed about others, you can reorganize your plans, improve your health and bring more satisfactory results where others are concerned. Circumstances may seem trying for the time being and you may be disappointed, but do not allow this to disrupt your plans, for next month you will be able to see farther ahead and to plan with more determination.

Refuse to become involved with arguments or disputes, as there is a need for agreements that will call for your tolerance and goodwill. Attend promptly and wisely to any legal matters. You could find you have to be away from home for a short trip or find something different for a time in your residence during the month. Treat April as a sort of tidying up month, for any matters you decide to neglect now will become a burden to you later, and you don't want that.`,
    May: `While changes are unfolding throughout the year, this can be one of the most interesting and exciting months you will enjoy because of the new things coming up from time to time and the surprising events that take place. There is the likelihood of new people to meet and new ideas that may well excite you, and during the month, something of this sort could appear so keep yourself alert to the possibilities. Hence, some unexpected situations can work to your advantage if you manage well.

Your mind should be freer now that you realize a number of old problems have been cleared up and that a better understanding has been reached. You can now begin activities that will carry into the future. So do not be hurried, but go forward, be enterprising and work in any new direction offered that suits you.

Others may want a lot of your time and this could cause annoyances, but there is fun and pleasure in the month. However, there is a stand you must take, and this is where you should be sensible and do not become involved in anything that could undo the work from the last 18 months.

The warning, be constructive and do not allow even the little things to mar your good judgment. Your circumstances or situation may be frustrating at times, or you may be wishing you were out of it or doing something different. Do not be too concerned over the opinions of others, just be progressive in your own way. Your mind should be more at ease and the future clearer as long as you maintain patterns of growth and not just sit back and relax your way through the year.`,
    June: `There is a need for you to be patient at this time. If you exercise this fact and are tactful and diplomatic, you can bring about fine results and realize a closer association that will be of benefit to you in the future. Do not allow delays to trouble you. If you do, this may become a tipping point, for to be too forceful you may antagonize yourself and others and waste your time. Again, be patient in little things, as there is not much you'll gain for yourself, so be more cooperative with others. Unforeseen matters could easily cause you to stop and assess a situation. Make sure things are attended to without rushing at this point. Mistakes can be very costly. Work is still necessary to carry out your plans, as while results may not be apparent, there is much going on underneath the surface.

In fact, this month could be a turning point, a test of your character, as to how well you are handling the impatience you feel, as others may be difficult to deal with. Changes seem to take time during June, and too much push or drive on your part will only bring more delays, and upset your ability to constructively work through your plans. June is a month that has Yellow Flag cautions throughout. Should you not show patience, be observant and alert to what is going on around you, the yellow flag alerts can become red flags of danger, be warned!`,
    July: `This is a good month for a vacation if you are able to, and are up to it. Friends may be more available to you for socializing, and some new interests may arise from this. Something may inspire you and an unexpected idea could cross your path that provides you with greater results or improvements if you follow it up and use your head. Do not allow yourself to become too emotional from a negative standpoint this month, as it is a good time to enjoy what you are doing, to entertain, be entertained and to get on with making new friends and acquaintances. There is also a strong potential for a trip, if you can combine business with pleasure, all the better. Ideas now can lead to future interests and progress for you.

Remember to keep your eyes and ears open for any inspirational idea, and if something comes up, check it out as this is a time where you may be able to take advantage of this for your benefit. Do not let this month pass without making a creative effort. It's not a serious month though, and you could spend too much money if you are impulsive, so watch for this. But if you are progressive, and alert to opportunity, you can direct your affairs toward a considerable profit and be satisfied with yourself by your prudent actions.`,
    August: `You may have a strong urge for freedom and to live life and progress further this year, and this urge has been with you since the early months, but there is something else you should be aware of during August, something you should have a lot of respect for. This means that no matter what it is, which may give rise to a dangerous condition or involves risk, stop and evaluate matters prudently and carefully as August is not a month to play games with.

If you have not made a definite effort to do something worthwhile, you now come to a point in time where practical plans must be made, to clear away any obstacles and to get things in better order. This is a month to prepare and to act, and it is necessary for you to face facts, take responsibility and do what is demanded to bring plans to tangible realization.

Money, or lack of it, may be an issue making you feel limited. You may also not like some of the practical problems of the month but if you make the effort and go after results in a sensible manner, you will accomplish what you have wanted to do for some time, a sense of satisfaction will come with this result. Take care of your health, your diet and your exercise program. Not many have one, but if walking on a regular basis is all you can do, then make this a part of your daily routine. Meet all opposition that comes your way with initiative and engineer your own problem-solving system. Preparations for your future activities are now at hand and these must be taken care of. There may be a stroke of luck in the air so keep a watchful eye out for opportunity, and remember, especially for this month, when preparation meets opportunity, luck happens.`,
    September: `Things will change a lot between August and September. You have the chance for more freedom and something definite is now underway about your plans for the year. This is likely to be in regard to your personal involvement with your domestic and work-related areas and much to do with your living conditions. If you have used your wits, been progressive and not discontented during the year, you should realize that your life has taken on new meaning, that there are interesting new people and contacts, and much has been lifted from your shoulders. This is a good time to take up new interests, to be out there and to make public contact for your general improvement. You may even take a trip if you did not do so earlier in the year.

Others may criticize you and the possibility of arguments is still present because of annoyances having to do with old frustrations. Be understanding that what is done is done and the past has now become the present and you must be moving on. Go forward in a constructive and wise manner, for you have been set free from some old condition and responsibility. You made the choice from your past activities and have had to move on.

However, you may find new and more interesting people and opportunities entering into your life. You should have no regrets, but you should evaluate that what is now present is not a repeat of the past, that a new person or new place of work is not the same thing with a different look. Be cautious and realize that not everything is as it seems.`,
    October: `Duty and accountability on your part are part of this month's requirements. This is a result of the activity and changes of last month. There are obligations to be met and you seem to be doing things for others and are possibly concerned with the affairs of home or where your real responsibilities lie. Take on what you have to for all the right reasons and be helpful to others. However, do not allow yourself to be imposed upon but assist those who are genuine and will benefit by your involvement. People may ask favors of you, to repay money or to fulfill promises made. Pay what is owed and be fair-minded, for this month will not give you much time for yourself.

An emotional and personal problem may crop up, in spite of all you have done, but you seem to be prepared to take care of it in your own way and with your own understanding. There is no harm in providing your time and energy toward making good what needs to be addressed.

There could be a deeper purpose or thought-filled element added to the month that causes you to feel decisions have to be made and you will have to weigh up the consequences and bear the fruit of any actions you take. Whatever the outcome of the month, show caring and consideration for the needs of others, you will benefit in the end.`,
    November: `The year will have been busy right from the start, and November offers you a time to slow down and reflect on what has happened to you and your life. It would be a good thing if you could schedule some time to rest and be alone for a while. Look after your physical and mental health by getting away from the crowds and from too much running around. You may find that you are more alone, this is not such a bad thing for the time being, as next month becomes far more adventurous and some rest and relaxation will be of benefit to you.

You may feel discouraged, simply because you are tired and know you have to think some matters through. This is not the real condition, as things are mostly in your mind and your feelings are entirely based on your thoughts. So stop beating yourself up and begin to think about the future and about being prepared for what is to come rather than what has been and cannot be undone.

Have faith, do not lose sleep over what others are doing. Keep matters to yourself and say little. Let others work out their own issues and keep self-control. Avoid any misunderstandings by trying to see things in the right light and, in this way, a deep realization will be gained which will help you to continue to take care of all your problems. If money is slow, do not worry, for things will turn out better next month. Silence is a good policy, as is quiet determination.`,
    December: `Finances should improve as was suggested last month, but they will not come of their own accord. You will have to make things happen but the opportunities are there for the taking if you can see yourself getting up and going after what you want. Conditions will be greatly improved, especially if you did not strive or drive matters too hard last month. There should be more freedom and enough money to do what you need during the Christmas break and things should turn out to be pleasant and interesting for you and all concerned. Trips for pleasure and business may come about suddenly, and with good judgment, you can accomplish all you had in mind to do last month.

You should also realise by now that the year has been one of great importance, and you are now really free from many of the old challenges as the New Year approaches. Have a happy Christmas but don't overspend if you haven't planned for it, or have spare funds to do so.`,
  },
  6: {
    January: `This is an important month, for it shapes the future and holds so many promises, but on the surface you may not see this, and instead feel held back. You may also feel that others are opposing your ideas about things and this could cause you to think about your family or the future. This year is about personal responsibility, if not your own, then those of your family, others close to you, or work colleagues.

Things may not be as bad as you might think they are. Your thoughts and desires for improving your situation, and accomplishments, will be behind these feelings you're experiencing. You may feel you have to make a move or change your plans that could have recently been brought to your attention, and in many ways, you feel you have to make a decision soon. The prospects for accomplishing things are good, but probably not just now, and it would be sensible to do a lot of thinking and watching to make sure you have the right idea and do not make mistakes or cause resistance from any you are associated with.

In doing so, you will get a lot done if you push ahead quietly, but in a calm manner and using good judgment. If your plans seem blocked, don't worry, let others adjust their activities on their own, as any forcing of issues on your part may cause disruption.

Be patient and keep your thoughts to yourself, otherwise losing control now might upset the whole pattern of the year. Anyway, before the month is over, the whole way ahead can clear up, and with the help of others you may find yourself making the changes that seemed a little challenging at first. However, it is wise not to talk too much about any of your plans, and especially now as this is still a thinking or planning month, so put aside any ideas of surging ahead for this month, for the time is not quite right to forge ahead just yet.`,
    February: `This month you will be quite different from last. Now you have to put your thoughts into action and manage any financial or other material matters that will arise. Get busy and organize all you do with an efficient temperament. You may find any help you need where matters of property or management of assets and the people around you are concerned. As such, there could be expenses to consider, but this will be fine as long as you have been diligent and kept those who are helping you informed.

Family affairs, or people who are part of your close circle, may be asking a lot more of you, even demanding your time and assistance in various areas. You will find this an important month, for any major events that are due to come your way could present themselves for your attention. A lot of inspiration can come from your activities even though there is a lot for you to manage. This is the result of all the thinking and planning you did last month.

This is not a time to be extravagant, for there is a lot to consider regarding money or property, and all of this year you should keep your eye on expenses and your budget. Should you suddenly have a strong impulse to throw common sense to the wind, stop and check yourself, as this will not benefit you or fit with the year's activities and timing. Wait until April and reconsider your situation then, as the timing is more suited for you to venture forth then.

It is all right to indulge now and then, but overall, the year is asking you to be shrewd. There will be many demands on you to manage efficiently and employ your time and money wisely. Exercise patience and use good judgment based upon your past experience, and the knowledge you have gained. This month will keep you busy, and there is the possibility of business dealings where you will need a good head on your shoulders.`,
    March: `March is a tidy-up and get-things-finalized month. There will be a lot of things to deal with and complete, be it projects, legal matters, personal affairs, or the involvement you have engaged in with people and friends from the last two months. However, once more, do not rush ahead too quickly. Get the work done efficiently and rewards will show themselves for your studious efforts.

You may feel a little lost, between the past and a yet-to-come period of your life. Perhaps you are wondering how to manage where you are finding yourself, and your thoughts and aspirations. It is prudent to focus and clean up what needs doing, but keep your mind on where this is all leading you. Allow your mind to think about some line of interest that you can engage in or entertain yourself with after you have finalized tasks required of you this month.

Keep an even temperament, be thoughtful and considerate of others, and in the midst of the many things that have to be done, you can make new friends and enjoy old ones who will help make this year very interesting. Young people may be involved and seek some of your time, but they can be of help to you also, so enjoy what comes of things as you move through these few weeks.

You may find your emotions are affected or stimulated during March, from within your own circle of activities or because of the needs of others who have crossed your path. Avoid being dominant and possessive in the midst of your dealings as this can lead to periods of intensity which are not constructive to your present journey. Keep alert for new and helpful ideas, and something is likely to be completed which will be a relief to you.

You may feel tired and a little anxious at one and the same time. Health matters, yours or those of others, may be present, so it is good to make sure you have time to rest and to give your mind and body the once-over. See a doctor if you feel the need. Tolerance is important now and a broad understanding, for resentment has a way of creeping in this year, and if it takes root, it will knock you off your perch.`,
    April: `Things of a different nature enter into this month. There is an idea you can catch hold of, or it may be just an old one that comes to the surface that you can take advantage of. This is the time to take action and move forward as was mentioned back in February, and you can now do the things that are necessary to bring about the improvement the year promises.

There will be a lot to do however and some pushing will have to be done to get the ball rolling. You will be busy making arrangements to better manage your present situation. There may be a few interesting ideas floating around in your head, so to avoid any plans you have not coming together and taking shape, determine a plan of action and be sure to get off to the right start.

Overcoming any moods that arise from things not moving as fast as you would like is necessary, as pushing things when you are not in a good frame of mind is when things go wrong and break down. Slow down, pace yourself, do what is necessary, and you will find things get done more quickly than you had thought. Self-control is very important during April.

There will be demands this month for you to know what you want in your relationship to others. Face and accept your duties and your responsibilities where necessary. Even though you may want to be up and going, you have a duty of care required of you as well and you cannot shrug this off without consequences for your actions.

Adjustments are likely to be part of the month's experience, and again harmony, and the good of all, is important. Do not take on so much liability that it cripples you and restricts your personal desire for improvement. You may have many irons in the fire, all requiring your attention.`,
    May: `There are many small points and things you should be focusing on this month and much could be placed on your shoulders to manage, even where other people are concerned. Adjust your attitude this month and work at keeping a calm disposition when you have to work with others, possibly more so than you would freely choose to do. The best results will be gained if you see how your input helps those around you, and this may be challenging, especially when you are trying to figure your own concerns out.

The month will appear to pass quickly if you become involved with the details rather than trying to avoid them or push them to one side for attention later. Doing that will bring problems to bear, so share your time and work to a fair schedule. It is to your advantage to cooperate with people and to take time to discuss any matters of importance with friends, associates and relatives, for a clearer understanding. Don't get hung up on the little things. This also applies where emotional self-control is paramount.

There is much going on and you should assert yourself where necessary to some degree, but use tact, as some matters you are involved with may not be all that clear right now, so a better understanding of any situation you are involved with is essential.

The benefit of tact and diplomacy, and by knowing the fine points of all your undertakings, is that you may be able to turn things to your advantage and gain better results than you at first thought possible. Surprises this month are not out of the question, especially where others are concerned. Any matters, should they arise at all, may not be vital, only interesting and not too important. Keep a clear mind on what is going on, manage money well, keep your thoughts to yourself to prevent any repercussions and the month will pass without too many challenges to confront.`,
    June: `After the potential drag of last month, you may well feel you deserve a break and so now is the time, if you have it, take a vacation or at least get up and get going with something that allows the wind to blow the cobwebs from your mind. Routines and the slow pace of the year can be eased up more now. This is the one time during the year when you do not have to think too seriously about your duties or the confines of your recent responsibilities. Do things that interest you personally, that give you inspiration, get together with friends, take up a hobby and socialize. This is a get up and go month!

Become more involved in your pursuits and indulge yourself in what you like doing best. Become more engaged in quality or enlightening conversations and discussions, at home or at your workplace. Your energy now is a little infectious and will be an important factor in lifting the spirits of those who are close to you or who have association with what you are involved with.

Should you feel the urge, spend a little money on yourself, but not too much, for practical matters are due next month. You should be a lot happier in some way, even though there is still a fair amount of responsibility required of you. Begin to expand on your ideas and ideals now, for these are important. Still, control your activities and be careful of what you say, for talk and gossip could trip you up this month.

Should you listen to gossip, particularly about those close to you, the full extent of any truth in what you hear could reveal itself soon enough, if not already.

You have the opportunity presently to teach, protect and advise. Keep busy throughout June and be willing to listen and advise on matters so you gain a better understanding. The right thing to do this month is to look for any opportunity to get on with any project or offer and to profit from your input. Financial rewards are possible, so use your brain and be willing to work for it as you move into July.`,
    July: `Now we are down to the practical part of the year where you will find yourself more involved in the day-to-day and routine aspects of your employment. You will find there is a lot to be done, and you might even feel you are carrying much of the weight of your work on your shoulders.

This month has all the markings that will bring you to where you may have to make decisions, potentially of a serious nature, so be wary of anything that may be the cause of accidents. Conditions like this may occur if you drop your guard and throw caution to the wind when you should be alert. Don't mess around, get on with the jobs at hand and show your ability to manage no matter what the task is.

You can get help from those around you but will need to make sure you are in control or in charge of what is going on to some degree. Remain transparent to those in authority as there may be some recognition possible because of your good work. However, this is reliant on you getting the work done and seeing things through to economical and well-managed outcomes. A real effort on your part will bring good results this month.

You may notice there is something different during July, in that your living or working conditions are changing, or you may be under somewhat different circumstances. You may be interested in things you never thought of before and begin to realize that a foundation has been placed for more money and financial improvement, now and later in the year.

Be careful of what you eat, as you could cause digestive tract upset. Otherwise, money may have to be spent on health matters during the month. Although you'll be working hard, pace yourself and don't burn yourself out, for your health, and the health of those you care about, are important.`,
    August: `This month is busy in several ways because of the freedom or different things brought about through your efforts and application of last month. You may well be excited and pleased, and mentally freer to work on other matters which still need to be dealt with.

August is a progressive period for you, and it's possible you will be interested in or connected with public affairs and even some administrative matters may come to your attention. Take on what you feel you can handle, make sure minor matters are seen to, and be diligent. Check agreements, contracts or proposals thoroughly. Don't only do practical undertakings, but take care of all of your personal and business interests.

There may be a lot of public interaction during the month and you could be on the move with your ideas, which can alter your plans in regard to an association. You may even find that you are the subject of discussion by others, and you may be forced to take it and stand for what you feel is right. However, remember, this year is not all about you. This is a year where you are charged with responsibility over others, their welfare and the welfare of those affected by your actions and duties. Even the small things you do must in some way benefit others. Service is really your keynote all through the year.`,
    September: `Duty and responsibility are determining factors in your life this month, although some of the details should gradually begin to lift as the end of the year approaches. You should be able to look around and see what has been accomplished, and you should be satisfied about it, even though you have paid quite a price in both thought and effort.

You still have to make adjustments in matters close to home and possibly at your place of work where others are concerned, and the broader aspect of your success and future should show up as being worthwhile, but more so if you have been a good sport with your undertakings and willing determination.

Demands made on you by others inside and outside of the home have built character and resilience and have the potential to bring out the compassion and generosity of your nature. If you look back on the activities of the year and feel any resentment, and have hard feelings toward others, then you have not gained all that the year has offered you. And for a while during this month, you will still have many demands, whether it's family relationships, love, or money, even so, generally your affairs should be more settled.

If problems arise, talk them over heart to heart with mutual understanding and sympathy, as they can be worked out satisfactorily by doing so. Love affairs, marriages, divorces, and all manner of human problems may touch your life this month, and probably have all during the year. The former months of the year leading to this point have given you the chance to gain an understanding among those you associate with on all levels. Be caring and give some of your time and personal attention to others.`,
    October: `This month may find you in deep thought and alone in some respects. This could be due to aspects of your own choosing or circumstances over which you have little or no control. You are likely to be mentally tired after the multitude of activities and involvements of the year and you need time to rest, relax, and regroup your thoughts. Take a wider view of life from its deeper side.

Even though you have much settled and plans should have worked out, you will still have a number of details to think through regarding the arrangements and methods by which you can lift some of the responsibility you have been carrying, and to some degree still have. Be careful what you wish for. There will be something you do not want to talk about, or do not want people to know. It is well to say very little, but be sure you present a happy mental attitude even though there is some uncertainty present.

This will work out all right if you keep inner strength and have faith in yourself and are willing to accept help. If you think that things are not as good as before, this may be just your state of mind. This is a rest period for sure, a reflecting month, and it is best you watch, wait, and give time a chance.

Again, be careful what you wish for, it may come true, so do not undo the progress of your life by worry and being anxious. Fear will defeat you. Remind yourself of what you have accomplished this year, watch your diet, and build up your nervous system. Do not be too serious in your approach to life in regard to public affairs or things outside your immediate control. Any mistakes this month may bring large effects that you do not want in any way, shape or form. Pay heed to what you have been told!`,
    November: `The pace of the year changes yet again and the events of last month are lifting and allowing you to push ahead once more. The quiet approach and the belief in yourself you will have thought about last month will support you this month. Business activities should be carrying on and any management or money matters should be your focus all during November. Your efforts now have a great deal more influence than you will at first realise.

Property or material matters of any form are to be considered, and some plan of reorganization may be born for final arrangement and improvement connected with the year's activities. Be businesslike and stick to what you know, for the way is here, and there is no need to be overly concerned about results if you are capable and clever.

Be in tune in all your relationships and associations, and join with those who are successful in your world, for this will bring you assistance and offer you a position of importance in some manner. In fact, the end of this year of 'service and responsibility' should give you recognition and prominence through the good work you have done, with any settlement and the management of business affairs.

If a deal or agreement can be entered into during this month, it is a good time to approach those who can support or offer some assistance with your plans or projects. This is a time to be assertive and make the effort to gain what you want. Not acting now will very likely allow the window of opportunity to pass and it may not come again for another fifteen or sixteen months.`,
    December: `The last month of the year carries a strong message. It brings settlements, completions, yet something pleasing in the way the year has turned out. You should be much happier concerning home and family matters, and you can do a great deal for those you love and those who have helped you. You do not need to carry too much Christmas responsibility, but you will feel happy to help out where others are concerned, even though you may find you are the one that people look up to for providing service and inspiration.

Christmas may seem strange in some respects, even though you are happy, for you may be alone, away somewhere, or conditions may not be as they usually are. There could be a little disappointment in this, and you might even feel left out of things, but on the whole you should find yourself receiving much love and appreciation.

You may be thinking ahead in some way about what you should be doing next, as so much has been accomplished and settled. Life is gradually turning your thoughts and talents in a new direction, for next year is when you will be more withdrawn, and will have the time to reflect and begin to develop, and design your future, as you have not done before.

It may be February before you fully realize this, but right now you should have a foundation upon which to stand and only need time to open the door to new personal interests and opportunities. As a final word of advice, make sure your health and mind are in a good state and you have no medical or stress-related concerns. Next year requires you to polish your personal life, inside and out, keep fit and check your eating habits and your mind will become sharper for your efforts.`,
  },
  7: {
    January: `During this month, you will be busy with loose ends and there will be several things to think about and work with. Any matters having to do with property, possessions and business arrangements are most important and need to be managed carefully. This will help you free up some of the duties of the past months. It may take a few weeks more before you clear away your previous responsibilities from last year, so right now, you should be efficient and businesslike and do what you know is necessary to get results.

There may be expenses connected with the month or demands for money because of past obligations, and a decision will have to be made before the month is over. It is advisable to estimate your ability to appraise your situation with the assets you have with sound judgment, and without too much personal feeling or sentiment. Take a clear-eyed stance on your position and if you have to sell a personal item to clear up a debt, do so.

But you should soon begin to see the way clear and to realize that your life is going to be quite different from that of last year. This is based on the fact that much of your past duty is behind you, and you may be feeling a little tired and want a change.

The news for this month is, there is new opportunity present. The opportunity may not be exactly brand new, but it can be an opening or a way through which you receive help or ideas enabling you to make the arrangements for things you have in mind. If you have patience, money or finances will work out all right and enough money will be at hand to work out any plans you have. In general, this is a month where you will initiate or develop ideas, work them through in your mind, and see the merit in them. Don't rush things, this is not the year to do anything on a whim.`,
    February: `This is an important month because it brings so many things to a head. This may not be initially apparent to you in the early days of the month, but what you are thinking about and what you want for yourself will set the trend for your actions and you should make an effort to think things through clearly, and not allow yourself to become confused.

This is a year where you need time to evaluate things and look deeply at yourself, and where you're going. Your job, relationships and duties have to change or be revamped of your own accord. Only in this way can you eventually find the time to be more alone to study, or take up new mental or other interests. So if you find you are more alone now, or that something has come to an end and you have little involvement with others, don't let it bother you or think there's a problem. Just be glad that so much has been accomplished and that past work and efforts on your part have been finished with.

This is a good time to wind up activities you no longer feel are important, and without feeling guilty, leave the past behind you, and let go of situations that have no real further use. If you do so with care and without misunderstandings or arguments, you should resolve any uncomfortable matters with others without any fallout.

The theme of this month is about endings, but the trend has to do with your personal feelings, how tolerant you are, and how you show compassion. Try to manage your financial responsibilities even though you are withdrawing your interest or involvement. However, this month can provide a great deal of interest and pleasantries if you maintain a good attitude, are free of intolerance and resentment, and allow the law of attraction to begin to operate. This month carries the essence of change, separation and deep thinking.`,
    March: `Last month was not a good time to forcibly push anything in a willful manner, as it was a month for thinking and deliberation. However, during March you will find more opportunity to take action on the plans and any conclusions you came up with last month with relevance to the future. In fact, you can now go ahead with new plans and you should be looking forward.

The future is important now as there are many experiences you will encounter on the road ahead. Full results are not likely to be for some time yet, but you can move forward quietly and begin to get your plans in order. Just don't be too forceful or purely self-interested, for even though this is a year to be thinking about your self-interests, you should not be self-centered and causing stress to others.

By now you should have gained a great deal of experience and knowledge, and you should be able to understand things much better and get on with others with more ease. If people still seem to impose on you, make sure you assert your position or ideas very clearly. Do not become involved in any domestic or business problems of others more than you feel is right. If you meet any delay or come up against opposition this month, remember that the secret for getting results this year is through confidence and a deep relaxed manner, not by force directed toward others. Get a lot of rest, for your health will be best when your mind is kept uncluttered.`,
    April: `Even though this is a year where you will be doing a lot of thinking about many things to do with your life, it is not a bad thing that you spend some, if not much, of your time on your own so you can reflect and organize your life for better times ahead.

It can be a very busy year in many ways, but right now, during April, you will be aware that the pace of the month is slower so you can look over any details you may have missed or need to focus on, and reduce mistakes with communication or agreements with those around you. Patience and cooperation, rather than forcing issues, is the right action.

It will not be until the end of the year before you have the ability to really take the reins of life back into your control, so for now, make sure you are taking care of business and manage things that you may otherwise overlook if the pace was faster. Use tact and diplomacy where others are concerned and tune up your listening and observation skills, as these will help you more than you realize. Right now is a good time to develop your mental skills or at least sharpen them, and any study or course that will enhance your mental skills will benefit you.

Matters of the heart where others are concerned may affect you and bring emotions to the surface, positive or negative, but certainly they will be on your mind, so be prudent and careful how you manage yourself in such circumstances. You may be at a point where you are meeting with people who are different, and proving to be rather interesting and even helpful, but be aware these contacts may not be permanent or lasting.

All during this month keep your mood under control and try not to be too hard on others when trying to put your thoughts and ideas across, especially if you are under any pressure. It would be a good thing to say very little about what you're working toward, at least until the end of next month. Keep up your health and give your body a boost by eating healthier foods, as this will help you keep in good shape and you'll get more enjoyment out of the work you have to do.`,
    May: `You should be more aware of a happier state of mind all during the month because so many little things have worked out and also because (hopefully) you managed so well last month by being patient and using tact so you could maneuver things into line with your ideals and desires.

This may be a good time to take a vacation or trip so you can get some fresh air and experiences into your life, giving you a clearer picture of what you want to do. It would be healthy for you to do something for the sake of fun or pleasure during May.

Follow any inspiration or impulse to do something creative, pick up a new skill, read new topics or just express your energy by getting involved with something that strikes your interest.

Make a constructive effort and do something worthwhile, otherwise if you're feeling moody or carrying feelings of hurt, or talk out of turn, you'll regret doing so and the rest of the year may bring sorrow or regrets. There are likely to be emotional upsets because of what others have done or are doing and you may be affected deeply by what is happening to yourself and even friends, relatives and those very close to you, but it is not likely that you can do much about it so try to be more understanding.

In many ways, this is one of the turning points of the year and you should think about, and give some time to understand, your own feelings, and be diligent when having to deal with others. Keep quietly moving forward toward your goals or dreams, and if anything disturbing crosses your path, have self-control and believe in yourself. Get some fun out of this month and be a good friend to those who enjoy your company.`,
    June: `This month is quite different from that of May, for again you seem to be called on to get down to work and to be more practical. At least, you need to deal with the ideas of last month in a practical way to place the foundation for the projects and interests that are coming your way next month. You may feel more serious about things and maybe even let down by others, but you should snap out of this for there is work to be done, and a lot to be managed to get things ready for your future and the work you will have to do. You have to apply yourself to what must be managed and see that everything is running smoothly.

If you are feeling the pressure of finances, don't make a mountain out of a molehill right now, you will be able to manage things soon enough so don't focus on what you cannot do as the time is not right. This is also not a good time to take a vacation or to develop or get involved with new interests. You have to be very practical and get on with the work at hand and make sure all your affairs are in better order.

There may be important, if not serious, matters to consider and you are likely to feel some things are going too slow, but you cannot rush anything. Even if you seem to be the burden-bearer, say nothing and just get on with whatever has to be done.

I will keep reminding you about your health this year, for you could experience bouts of physical challenges or lack of energy, so maintain a good diet and a reasonable physical fitness routine. Just keep your feet on the ground for the time being and do what is necessary to get the results you are hoping for. Any big ideas now are for the future, you need to work on the things at hand. This will bring the required balance you need and patience during this time will be beneficial to you. A misunderstanding could pop up again this month, but you can manage it and not be too bothered if you analyze what has brought it to your attention. Remember, this is not a time where you have to be pushing things along, it is a time of repair and reflection on developing ideas for the future as you clean up the mess of the present. If you have not gained an understanding of situations you are affected by, get the advice of a person, friend or lawyer to help you. Conditions are such that you will probably feel differently in July.`,
    July: `A feeling of release or freedom should be experienced this month, and you can, if you wish, go places and do things, at least do what you couldn't last month. If this seems impossible, find some new interest, study or get involved with a book, lecture, or sport which will bring variety and a needed interest to your life. The month will be eventful in its own way and will bring a new variety of activities and contacts to you. In many ways, you will be doing different things because of the practical management and work you should have done last month. You may feel a little restless and discontented and you can make changes if you want, and be finished with some of the responsibilities that have burdened you. There is a helpful influence during July and if you keep alert, active and are resourceful, the affairs you are engaged with and those around you will bring interest and a variety of experiences.

Spending some time thinking and self-analyzing during the months of this year, as there is a strong desire for a new life and a better way and means for you to express your talents, and this month offers the opportunity to take steps to improve your mental outlook, and interest in the intellectual activities of the world. Have a good time, but do not be in too much of a hurry, and avoid risks based on hasty or impulsive activities, as this year demands more character and pride in yourself, and the development of wisdom and intellectual improvement. Take care of legal matters and keep up to date in everything you do. Even though this year keeps you a little in the background, it does not keep you out of progressive activity or idea development.`,
    August: `You may be surprised to find yourself in the midst of responsibility this month and be wondering where the solitude of the year has gone. Family matters, duty and adjustments to affairs of your home and relatives are likely to appear, but this may well be a pleasant thing too, and of your own making, especially if you have taken a trip or are visiting.

Regardless of what you are doing, the outcomes of your actions, positive or not, you have to weigh up all you do this month and take no undue risks, but keep busy nonetheless. In so doing, you may find something of a pleasing nature will come through children or younger people. Take things as they come, and have sympathy for others and help them with their problems where you can.

A feeling of resistance or restriction, limiting you from doing some things, may be present, but you should not pay too much attention here. Just talk things over and do what must be done, and you can adjust matters to suit your situation. In the end you'll have a better idea of what is being left behind, and of interesting changes the year has brought to you.

You might get the idea that there are interruptions to your plans, and this could be slightly annoying, but this is just to help you understand certain conditions about yourself, and cause you to look over your plans to make sure you have them well arranged and thought out.

If you do not seem to be able to move forward, go back and continue to study or look things over, and maintain your mental and physical health, even if you feel there is no need. The point is, you are still under the umbrella of an 'internal audit' on yourself and you cannot get up and push ahead just yet without possible repercussions, so take time out for some relaxation and simple pleasures, as next year you will take up matters of a more serious nature and get back your ambitions without hindrance.`,
    September: `There is a potential for surprise this month. This may come through others or work you have accomplished in past months, and even past years. The law of attraction is working on you now, and this is the best method you can use to get things done during September. Be cautious with whatever you do this month and take no uncalculated risks. The mental work you have done during the earlier months should begin to bring results.

Self-control, quiet work and study are still very important for you to be engaged with. It is necessary for you to keep control of your conditions and of yourself, for it may seem to you now and then, others are wrong or that you are wrongly placed or in the wrong environment. You can change this to a degree through being patient, but it may be just as well not to strive for anything and let things take their course.

Take a break to rest or change things, but keep your health up to par and work for what you believe in. Others may not live up to their agreements and be annoying. However, you will discover something about yourself or others that will help you make later plans, and it is very likely that a crisis is beginning to shape up, coming to a head, maybe in November. If you feel you are standing alone, or not treated with the respect you deserve, just mind your own affairs and let others take care of theirs. This is not being selfish, it is exercising wisdom, and may save you a lot of unnecessary talk or arguments.

Keep your mind and body rested and ready for the next activity on your schedule. Something will be revealed or you will get a hunch about what to do soon and this will open the way for more business activity as next month opens. Watch and wait, and keep constructively busy as you do not need any nasty lessons for not listening right now!`,
    October: `After the slow and deliberate pace of last month, October will seem very busy. Business matters come up for consideration and rearrangement, and there will be financial matters to consider and organize, the reorganization of paperwork and any property dealings that are likely calling for your attention. Use good management. A lot of running back and forth, coming and going, will be connected with your work and home life.

Many other people may well be involved and a lot of things will be in the process of preparation, and this is likely to be about finals and endings that are more definite and certain as November gets ever closer. You may begin to sense the goals of next year and may be eager to get going with things. However, there are important matters to consider, but before this can take place, you should look further ahead for the time being.

Actually, taking care of the things at hand calls for proper business management, and this is important now. Someone around you may be hard to deal with or seem to turn on you or be unreasonable, but don't give this too much importance, and remember not to say too much just yet. A new angle or view about business and things in general will be gained by the time this month is over and when November is underway. A business offer and a chance to get rid of some old condition is a likely experience during this month.`,
    November: `Many of the experiences, plans, and activities of the year have been heading toward finals and endings that are part of November. Life may take a hand and direct your affairs toward these finals, but on the other hand, any such closing experiences may consist only of your own deep conclusions, and the decision to be done with something that does not bring you the personal happiness or progress you desire.

If you have had the courage to stand on your own feet and to be yourself, you should find that circumstances, and also friends and loved ones, will help you take the steps you desire and assist you in bringing about final arrangements for your future directions. On the other hand, you may have to give up something, and wait while others work out their future also.

In many respects, this can be a little confusing, but if you will just try to realize that life is always moving forward and you must be willing to move forward too, even if the way is not clear yet, even if you're not sure of what the future holds, you will find reward running through activities which, now and then, may be out of your control. It's likely that some matters are not your problem, and that you are only an onlooker, but the effect could mean an end to an association of interest, and a marked change in your life.

To conclude, many things in your life will be adjusted during November so you may go forward with a new level of understanding. Be generous, compassionate and forgiving where others are concerned, and try to contemplate the higher ideals and meanings you will have experienced and gained an awareness of throughout the year. This is really just the way it is, so go with the flow of things, but maintain control of your thoughts and actions.`,
    December: `The influence of the year now begins to pass. You can plan to take advantage of the opportunities that are present, or in your mind. Pick them up and sort them out for their worth, as a much busier and more involved year approaches. However, there is a short period of final tasks to be taken care of in January next year, so what you do now is in the nature of rearrangements, rather than trying to force issues. Remember this!

It may be February next year before you can move forward at full throttle. These present delays are likely to be due to events, or matters you had not counted on. This Christmas month will be busy and different in many respects and you can look for visitors and other unexpected issues, which may place demands on your time.

The subtle force which has been influencing all you have done this year to help you understand yourself is now passing, and from now on you will need to stand on your own feet, and use good judgment, and put your energy to work to produce more tangible results. Make an effort to make this a pleasant Christmas and gather your initiative and energy together for a more proactive and productive year ahead.`
  },
  8: {
    January: `During this month, something may be brought to your attention or raise your thoughts, at least, about property or possessions. Should you become aware of this during January, it is not a matter to be put aside, but noted and even acted upon. As the whole year is about the transition of property or finances to a reasonable degree, this is a rather strong point and may be about your home or even your place of work, or where money will play a major role.

The decision to do anything with regard to these matters may be connected to plans to move on from something in order to gain new fields of endeavor or interests. For a while, you may feel uncertain, but gradually you will appreciate it has a lot to do with last year's activities, and there is now an opportunity to get ready for future change.

Any decision may be simply a reorganization of your affairs for better order and system at home and in business, and will be based on your ambition and desire to be up and doing things. Keep goals in mind, even though circumstances may delay you for the time being.

There may be disappointment in some things, but this is probably because a little more time is needed or because you are in too much of a hurry and have not looked far enough ahead. It is also possible that legal matters may enter into your life this month and you might have to let go of something to clear the way for more definite action next month. Broaden your mind at this time and appreciate the workings of life in general and know that everything has its own pace and agenda. You will not achieve anything by forcing matters. Show a little compassion and understanding where necessary. This is not a time to ask favors, or force issues, just attend to what is at hand.`,
    February: `This is the important month of the year for taking action and getting on with your plans. Anything to do with business and/or family matters, especially where you have more ability to express yourself, your ideas, and ideals. There is a lot to think through this month, and if a family or business-related matter brings even a minor problem to your attention, you must address it without delay as there are traps in any overlooked details. But pay equal attention to large, and small, matters this month, and you will find things favorable for moving your plans forward.

The month will begin to show new activities you can choose to enter into, and you should start to feel inspired by what you see taking place. Take any challenges as part of the month's experiences but don't focus on them. Keep a determined hold on things and use your initiative, as this is a 'beginning time' for the year.

Results may not be fully apparent just yet, so it's prudent to discuss things with others you know who can support you. Unless everything is placed on the table, and ideas and opinions are frank, there may be frustrations rather than progress. You can win your point if you have a securely structured plan, use good judgment, and have properly evaluated your abilities.

You are well over halfway between the old and the new, and the future should be opening up nicely now if you use your brain. The things you have started can begin to roll along this month and you should be experiencing a feeling of advancement, even though there are still some hindrances along the way. It is possible you may receive an offer or proposal that will bring a smile to your face and you can make money or obtain the support you need to help push things forward.`,
    March: `You should be in a happier or more satisfied frame of mind this month, because of the results you are starting to achieve and because a lot of the minor things do not seem to matter anymore. You should now be able to do what you have wanted and planned to do, in alliance with others. However, you do need help and good advice for some of the more intricate aspects of your plans. In fact, all during this year you will have others to consider, and will be working with them to get the best results possible. You may be challenged by some of the opinions of associates, but new and developing conditions will interest you, and new means to achieve your goals will begin to present themselves.

This is a month to discuss matters and gain cooperation with others. This is where a good understanding of what you are doing and why you are doing it is an advantage, making sure the rest of the year runs as you have planned, and that you do not worry about the small stuff, because you are being diligent with your intentions.

Some minor matters of a personal nature may present themselves to you and add frustration to any plans because you might find it difficult to attend to them right away. Just be patient, for some of the activities taking place this month are temporary, like stepping stones leading to an easier road ahead for you. Keep your goal in mind in spite of delays.`,
    April: `Last month should have shown you the general trend of the way your plans are going. However, this month is important for the results the year promises, and should be starting to give you more inspiration and drive.

There should be more pleasure, entertainment and maybe a trip as a result of this month's activities, and you are likely to spend money. But this is a time not to be extravagant, but to add something small to lighten up your day's activities.

The month does provide the chance for you to follow personal desires and to do things for yourself, especially along lines where you can 'let go' and enjoy any activity where your inner passions have an interest. Keep in mind though, this year is not a time for impulsive or thoughtless actions. You still need to exercise good judgment and efficiency and estimate your ability to get immediate results. In this way, you will save any mental anxiety, especially as you look ahead and are satisfied you will achieve the milestones you've planned.

Do not sign away future rights in any arrangement just to get temporary results right now. There is a lot at stake and you need to stand up for your rights, but continue to add inspiration and creative imagination to your work and to the plans you are undertaking.

Courage is necessary to make steps in a new direction if you feel the need, but do not neglect any matters requiring your attention, and those that will need time from you in the future, as the present and future are forming a direct path for you.`,
    May: `This is a very practical month and one where you should be looking for any matters that could become problems if you are not careful. As long as you evaluate any risk areas before you enter, or engage in any activity, whatever they may be, then you can certainly benefit and even profit from being diligent.

Take care of your health by watching what you eat and drink, as food sometimes becomes a crutch when you feel low, and fast food or excessive alcohol are not the answer to any problems, especially if they are of an emotional nature.

Face facts, no matter what they are. You have to aim for results now and there is solid work connected with this. Everything has to be, or should be, put in order, which the month demands. If anything needs to be reorganized, get it done now if you can.

Your ability to work hard and understand the practical values of what you're doing must be brought to mind with all your activities. There might be frustrations about money, but you will manage if you keep your head, and do not allow yourself to be confused by others' demands.

Think your way through and be sure you know what you're undertaking, especially if you have to sign agreements or contracts of any sort. In some ways, you may not like the speed of this month, but with all the details needing to be handled properly, and a slow mode where mundane work is involved, just keep pacing yourself, as a foundation must be worked on to bring your dealings into a more definite form.

Your family may call for your attention too, and there could be problems to consider with a particular family member or that of a close friend. If you put your head down and work hard on whatever is required of you, you will see things through. This may sound like a grind, but there is a need to get things done, to bring your work and responsibilities to fulfillment.`,
    June: `June will provide a little relief after the serious feelings of May. You might experience a sense of freedom from the restrictions and confinement that last month seemed to offer. This month will bring an increased level of activity and provide potential new interests or contacts.

It's possible you may have to travel, or at least be doing something different for the time being, and you can enjoy the experience.

There might be, however, a few anxious moments in the month with friends, and your help may be required to take care of something where your involvement would be greatly appreciated. You might, for example, have to take on a responsibility for some important matter, but whatever it is, it is good that you provide support and assistance here.

Throughout the month, do not say or act on anything with undue carelessness or haste which may bring about, or cause others to become annoyed, or create a problem between you and someone else. Put in your best all month and be alert and resourceful when meeting or dealing with people, or even the public. There is something for you to gain through association or contact with many people this month.

It is possible that legal matters and property interests could bring details for you to take care of. There is also a possibility that there might be some change in what's been planned, but there is a lot to be gained too, through any associations or partnerships during the month. The overall trend of the month is for new ideas, or means to do things, to be developed and this might come from helping others. Don't be surprised if an idea is formed by events of this month, and is something that will be good for you, if you handle it CAREFULLY, so for the time being, remember an idea shared is no longer yours.`,
    July: `There is a reasonable amount of responsibility assigned to you this month due to work and family or personal matters and this could be because of the activities and outcomes of last month. There are little things to deal with and some additional effort required by you to sort something out or get something fixed. It may be that you have to speak your mind over a detail or a discussion that is on the table regarding others and you will need to figure things out for yourself.

You will be in a better state of mind and could improve any outcomes if you discuss with others anything that requires your involvement and attention. This could include any health-related issues where your help and/or assistance would be greatly appreciated where others are concerned, i.e. with children if you have any, a partner, or even where you work. So providing support or care may be asked of you.

Any number of things could be loaded on your shoulders during the month and you seem to be compelled to meet the responsibility, but even so you do not need to give up plans with your personal and business progress. You can get a lot of fun out of your activities during July, even though you do have much to do. Just keep cheerful when duty calls, and this will be noted by others. Money matters can be adjusted for your general benefit, even though they might be slow in coming. Matters to do with love are on the cards this month, or at least a friendship or a new admirer, and maybe a touch of romance, hmm?`,
    August: `This month has its quiet moments and the odd highlight of activity, but in general, it is a time to pull back and make sure all is right and running smoothly. If things arise where you have to take care or improve matters, regarding anything, do so carefully and make sure you have checked all you are doing so you don't make any mistakes. This is a month where your care and consideration in doing things right is very important.

If you need to, take time for yourself this month, be on your own, to rest, relax, and recharge your mental and physical batteries. You have done a lot up to now, and see quite clearly where things are from what you have done, planned and undertaken, perhaps on your own, rearranging and organizing affairs during the past months. You may feel the results you are getting are not as you may like, but they are probably fine under the surface, and at present there is not much you can do about things.

You may feel a little isolated, psychologically anyway, but if you keep your thoughts to yourself and do not get flustered over what you cannot control, everything will work out all right of its own accord. The problem may well be that the struggle is going on in your own mind, affecting your emotions. Don't forget the progress you have made so far, you should have done well if you have been diligent and worked hard.

Business difficulties could straighten themselves out adequately and you should find you're in control of your affairs more than you may have first thought possible. You will be doing a lot of thinking about yourself and your rights and personal freedom, and should begin to get the hunch that you may want to make further changes or improvements.

As you think things through, look forward and back to the past, and do not allow any sentiment in, or get in the way. What you do from now on must be based on sound businesslike procedures, with good judgment, and not merely on likes and dislikes. Take up a new interest during the month and do things that make you happy in a personal and intellectual way. Remember to watch your diet and keep your thoughts about others to yourself.`,
    September: `You should be starting to feel as though you are getting circumstances under control again and realize that you have really accomplished business and financial improvements, and generally advanced through being diligent and practically applying yourself. This is in spite of the worries you have had to deal with along the path this year. This is a big year and marks the laying of foundations for your future in more ways than you may presently understand.

You may be feeling determined right now to free yourself from something which has not made you happy due to pressures and hardship you've endured, that may have tried to destroy your focus and peace of mind. Try to free yourself mentally by not caring too much, and by not sweating the small stuff. If you cannot exercise your inner urge for freedom, then have the courage to be done with what is no longer necessary in your life, to get the peace of mind that is more important than money.

A calm attitude and clear mind will smooth out any financial and emotional difficulties. Do not act headstrong. Get advice from those in a position of authority to help you understand what you should do, to help keep you from making any mistakes as you evaluate the past and your future.

Matters of love seem to have a lot to do with the decisions you're making and any unrest you may be feeling. It is advisable you do not turn away from a true and tried friendship for the sake of money or possessions. Earned love has far greater value than any amount of money can buy, so any feelings that you do not care, or are no longer interested in someone, may be starting to enter your mind. Do not let this be mixed with resentment.

New ideas you have may be enough to brighten an old situation or activity, and help you let go of or get over circumstances no longer worthwhile. It may take until the end of the year, and perhaps into next, before you fully complete the activities and conditions that now fill your mind with determination.`,
    October: `A good many things and events have come to a head now and it would be worthwhile that any misunderstandings between you and others were straightened out in a sensible manner, otherwise someone or something may go from your life that is likely to bring regret later.

Be certain of what you want to do about progress and activities, and get on with them, but you need to be very sure of what you're doing, and why, otherwise someone may be hurt and your actions may look bad to them, let alone how you may be feeling later. In some way, you will realize there has been a completion of your work or plan, and as you move forward over the up-and-coming months, you will see just where you stand.

There may well be demands on you for love, tolerance, and compassion and this may be one of the times when it is best not to be too proud to swallow your pride, that is, unless you are absolutely sure you want to go ahead with certain final arrangements.

This is a good time to be done with any possession, or circumstance, that has outlived its usefulness, or with anything that keeps you from moving forward in an enterprising and worthwhile way. Give thought to your worldly position and your place in the greater scheme of things. The personal affairs of others may be pushed upon you, but not for long, so don't get too involved, yet be helpful where you can. The changes you are experiencing are not necessarily momentous, mostly conclusions, mentally and philosophically, to help you plan your own way in life.`,
    November: `The tide has turned and this will turn out to be a very busy month for you, as many things will happen due to external conditions and to what you have planned. This will be influenced by the coming and going of others, and their plans. A lot more will be revealed almost suddenly, to help you take steps in regard to property, business and matters of the heart, which you know are important to you, and your attitude and standing will be strengthened by what takes place, and new light can be placed on your interests and activities. Give yourself the once-over for your health's sake and take care of any illnesses around you, or that you may have inadvertently come into contact with, so that you remain sound in mind and body as the new era opens this month.

You may not be sure of every step for the next two or three months, but it is better to move forward than to stand still, especially in the direction of self-improvement as well as that of any business matters you have going. You should be conscious of new work, means and methods, and possibly a new way of approaching things with a different thought process, and this will give you a lot of interest and inspiration.

This is a good month to take advantage of anything new or developing from what you have been involved in over the past months in this very industrious year. Although money may be a part of this month's endeavors, still pay heed to all the small details as this month has a lot to do with what is happening from now on, even into next year which is very different indeed from what this year has had to offer.`,
    December: `The final month of the year is important because it is the period of transition which will last for three more months. It may seem that there are two ways to go. If you have been true to yourself and have lived honestly to your character without pride or feelings of discouragement, the way will open up and show itself to you, and you will find a great deal of satisfaction from this, feeling it has all been worthwhile. If you have been careless or fought for your rights, and have thought of money and the finer things of life more than goodwill toward others, you may be aware of a loss and not know just what you want to do.

Going through a breakup or a separation brings a great deal of hindsight to the forefront. Use any pain for your greater good, as it may open a new field of endeavor and lead to many interesting and intriguing experiences. However, if you find something is breaking up and you do not want this to take place, then it is vitally important to be diplomatic, tactful and to cooperate with others and the overall circumstances.

Transparency and honesty will assist at this time to overcome any discord or disharmony, defeating negative conditions or the loss and loneliness that might come otherwise. If you feel things are leading to problems on a personal front as has just been indicated, and you are having doubts about what you should do, speak to someone outside your social circle for a clearer and unbiased view, this will help.

There is work and responsibility for you to get on with and you could be very interested in that. Someone will help you, and your own efforts should bring you the means to carry out any personal plans. Even though you may feel a little tired after the work and effort of the year, enjoy Christmas and take time for small pleasantries and happy social gatherings.

Your business ability, good judgment and positive approach to all your affairs, on all levels of living throughout this past year, has been an important factor and will dictate the way in which next year will begin to unfold.

Make sure you keep up to date with what is happening over the initial two to three months of next year, as by the time February arrives, it is a good policy to anticipate the unexpected. This foresight now will be most helpful and a valuable tool to help you over the next twelve months.`,
  },
  9: {
    January: `Welcome to the New Year, but right from the get-go, this is the time where you need to take stock, analyze, and think about your life, ambitions, what is needed, and what should be disposed of or gotten rid of over the coming months.

You will be doing a lot of forward thinking, as you possibly are not too certain about the future. It is likely you will begin to desire a change of sorts and want some uncertainties more settled. Although you feel there are things to get on with, it may be several months before any of the events and plans you are analyzing are dealt with completely, but keep your eyes open. Deal with what has to be done, when it has to be done, as you may be on the receiving end of unexpected results if you do not take precautions on things just ahead.

Among many of the events this year, you will have to make choices about what has importance, and what may need to be released from your personal and/or business life. This is your tidy-up year, so it is imperative that you strategize and plan things wisely.

Indecision and doubt may enter your mind, but it is your task to keep things on an even keel so you do not lose balance. Emotion will be a key player in your life over the coming months, so take control of anything that could cause you disruption.

Think back over the events and experiences you have learned during the previous year or two and decide what is worth keeping and what might be better to walk away from. Soon you will know there is a need for new plans and a new way of life and living. All will begin to take form in your mind and this will give you new reasons to move forward.

This is the time to clean up your act, tidy up matters like annoying debts, and get ready to move forward, even shift from where you are if the need arises. Over the coming months, plan ahead but please refrain from acting too quickly, at least until the closing months of the year when conditions will be more suited to making any major changes you decide on.

You will need to handle matters not thought of last year and there may be fears and doubts rising, but you can find this a key month that will turn the old into new opportunities and new relationships. Take your time over any up-and-coming matters and make any decisions after the required amount of diligence.`,
    February: `February is the time where you need to be alert to what is going on around you. Do not bury your head in the sand, or hope things will just get better. If you do not take care of the issues as they come up, you will wear them. Take the time to look at the smaller details, whether in your business or personal life, as you will be in the midst of a great deal of activity during the month. If something is not quite right, give it your full attention.

People who have a close association in your personal life, be it family or business colleagues, make sure you communicate and pay attention, or you may end up with a lot of regret by not listening. You may experience some helpful advice through others and beneficial ideas can be realized or given to you. This is more than objective assistance, as it can come through insightful ideas, so keep your mind open.

Any plans will move along slowly for the time being and you may be involved in matters to do with others. Consider them, so you may get what you want at a personal level. This is a good time to reassess your living or work situations.

Keep balanced and always work on being cheerful, even if it feels like you are pushing the old boulder uphill. Be careful of what you say, even though there may be annoyances and hurt, or frustration at what others do. If necessary, take legal advice. Have a health check if not already done earlier, as you may find that you have been caught off guard by something which surprises and disturbs you emotionally. Do not try to work it out entirely with your own ideas. Patience and tact are needed qualities at this time.

This may be a good time to meet new people to enlarge your circle of friends. Select those that will be uplifting and encourage you, and help push you forward, rather than drag you down like an anchor.`,
    March: `This month will find you needing to communicate clearly and concisely, but also be willing to take it on the chin. You may not want to hear what is being said at this time, but in order to salvage relationships, you really need to know what others think, and maybe what you have been oblivious to. There may be new ideas or inspiration that evolve from the communication, and help from friends that should also help lift your feelings. Taking this in stride will be necessary for you, so you can move on. Having dealt with any significant details will improve your way toward a better future. Old friends you have not seen for some time may give you inspiration, and there is the possibility of social gatherings and functions to attend this month. This is not the time to overindulge. Loose lips sink ships, as the saying goes, and you would be well advised to take heed.

Remember this is your year for tolerance and compassion at all times, so if family issues rear any ugly heads, be mindful that what you say can never be undone. Count to ten and respond, rather than react. This is a very good technique for any business matters too. You are likely to be aware that an old condition has changed or is changing. This whole year is about cleaning up, changing and moving forward. It will not be easy for you, but change is never easy as people are reluctant to alter things they wish to hang on to.

During March a new interest may come through a friend or a line of work or study which will give you the opportunity or pave the way for you to do something that brings new interests and inspiration your way. This may seem to be a relief, almost like a vacation, so that some of the difficulties may fade away for the time being. Cultivate an interest in others in spite of any criticism by family or friends.`,
    April: `This is a practical month and one that brings facts to the surface. This is the time where you need to be getting down to the basics and pushing your way forward with your plans and strategies. Communication is a large factor this month, and you need to be listening, not just talking, and deliberating over issues, and being diligent with everything. Nothing is too insignificant for you, even the tiniest detail overlooked could add burdens to you later.

Personal and business or career interests are at the forefront at this time, and you are realizing that you know in your own mind you cannot carry on in your old ways. You will be faced with practical considerations and may think about a move or change of residence. Even though you may feel annoyed and slightly discouraged, there is an opportunity present to rearrange the business and emotional affairs that have needed adjustment for some time.

Concentrate on getting results and be willing to do what is necessary even if results are not just what you had hoped for. Matters having to do with property, legal papers, and agreements call for the best possible management and good judgment.

The work done now should form a basis for progress during the next few months, and this time may seem almost too practical and a little more demanding than you were prepared for. You may feel more alone with no inspiration. You may also turn from one plan to another, uncertain which is best.

If you do not take advice, watch for any signs as you may be emotionally wounded by something completely unforeseen. During the month take absolute care and consideration of everything around you. Do not be impatient or hurry things along, and do not allow emotional unrest to interfere with good common sense. Serious decisions this month call for your utmost attention. Again, only take any calculated risks.`,
    May: `The month brings potential change and movement. This may have to do with your business and/or personal life. Shifting residence, or moving on from a partner, will be a tough but necessary change for you. The month pulls no punches and if you do not act prudently when required, circumstances will take over and do it for you, and that may not be to your liking. The situation may have been brewing quietly, and you may have a gut feeling or intuition about it. Now is the time to deal with it. You should find yourself very busy and active in the midst of changes and undertakings you have been getting ready for during the past few months. This is actually a good time for you. Changes always bring lessons and growth, so look on the bright side of it, you never know what you might achieve if you do not aim and act on it.

Even though plans are getting underway, everything may not be obvious as to the conclusions you may be hoping for, and timing is still a consideration. Advance yourself with determination and strength of mind. Remember that this month is the time to be up and doing, and to make changes, for your improvement. This is not necessarily the way you think it should be as others have to be considered as well for their perspectives.

This is only the fifth month of the year, and life may not be able to bring about final results until later. Change what needs to be changed, when it needs to be changed, and do not be too hasty if things do not happen as you want them to, when you want them to.

Avoid quarrels, arguments and disagreements, for they will do no one any good, rather they can upset and disrupt any well-laid plans. Family, associates, and loved ones may be part of the problem as you contemplate conditions. There is the possibility of some rearrangement of the plans from April, but even so, May is a good time to get things underway and moving forward.`,
    June: `The arrival of this month is where you need to take responsibility. Do not withdraw from any accountability or issue. This is where the buck stops, and this needs to be dealt with carefully and consciously.

From April to June you are in a period of transition with many adjustments to make, comparatively speaking, and you may become curious about some of the rewards which this closing cycle of your life promises, and see some of the improvements you have expected, all mixed up with the past months which have kept things moving slowly.

Now and then, a sense of uselessness you may have felt could appear because you are so anxious to know what to do and how to go about things. Time is still needed, for the tide has not yet fully turned, as there are matters of your life that demand attention and time.

You may even need to make a sacrifice or give up someone during this period, and it may be the very thing that finally shows the end of your dealings. It may be unexpected, but almost an essential element to allow you to clean up and move on.

This year you may feel a lack of vitality, so it is imperative that you keep your health up to par. This includes your diet and exercise routine. This is a cleansing year for you after all, and your well-being is all part of the package. Accountability and responsibility rest on your shoulders, and it is worthwhile to be known that you can always be counted on for dependability. These qualities are rare in this day and age, and will see you through the dark days, and into the lighter ones ahead.

There is little to be gained all year long by trying to force an issue with anyone. Should you rush results, even up to September, it might cause delays later and you could realize disappointment and wish you had waited awhile. This month may be an apex, or change time. A person or situation may leave your circle of activity. This adjustment may be satisfying for you, as the saying goes, out with the old and in with the new. There is also a chance that someone special has come into your life, so take it slowly and carefully, as you are in a constant flux of change all around.`,
    July: `This is probably the deepest month of the year and during this period you should find more time to be on your own, to reflect and ponder on life, where you are going, what is going on with you, and you may even analyze and do some self-appraisal.

This month should free you from much of the duty and responsibility of the past few months, this being the result of the adjustment regarding home and property, even any business or commerce ventures of last month.

Surprisingly, you may feel alone and not sure of what you want to do. This is when reflection is crucial for you, ensuring you investigate all of your options, and take the time to examine your past. This may be just the occasion to take a quiet trip, and get away for a while to gain a new outlook on future interests. Always aim to be optimistic, and smile, fake it until you make it, if necessary, and things will get better.

You will be deeply conscious in your mind and heart that you are finished with someone or something, and this has possibly been brewing for some time, and maybe you've been putting off or not seeing what was right in front of you.

The way to the future and what you want to do will still not fully show just yet, or at least you may realize you cannot act upon things presently. Your thinking is undergoing a radical change at this point and with what you consider about others, and life in general. This will all soon be transformed when the way finally opens up, and you can move ahead again.

You will feel that old contacts are at an end and new interests are not too far off, but for now, rest and relax, study and think quietly to yourself. This is the time when you mind your own business and let other people work out their own problems.

Your attention to your health during this month is also part of your thinking processes. You may find that you are not at your best and feel out of sorts. This is a good reason for you to take time out to rest and to get away from people and the crowd for a while. Have faith in yourself and your life, this is your shot at it, and what you do today will sow the seeds for the next nine years. If this is your test in life, then take it willingly and improve yourself to make your life a better one.`,
    August: `This month brings a lot of activity for your attention. This is the time where money will be changing hands, buying and selling, shifting locations whether it be business or personal.

This is where you need to take control over your own associations, the need to redirect affairs, finances and relationships with others. There is a business influence present and you are likely to be asked to give some of your time to consideration and analysis of a business opportunity or undertaking.

During this period it is imperative that you use good judgment and do not allow personal sentiment to affect you. Be businesslike and take hold of your dealings, and you should be tidying up unfinished business or activities to clear the way for the future.

Do not become involved in other people's love affairs or embattled relationships, these will take precious time away from your own course of action. If you must, give advice but do not allow yourself to become emotionally attached, for this is one of the times when you need to be strong and secure. Even in your own exciting associations, be wise and lay foundations upon which you can face the future.

Legal documentation may come up again at this time, and should be adjusted for final settlement. Make sure all is in order, so things will be tidied up sooner rather than later. Money may not be too easy but negotiations are going on with the various plans present toward improvement, and anything concealed will be brought to light.`,
    September: `OK, this is the time where results from your plans and execution of those plans over the past months will show. If you have been diligent and followed your schedules, then all should be roses for you. If not, then you should be on full alert. This is the time where the pinnacle of the year is set in concrete, the apex of all your projects. Things will all begin to materialize and you will discover sometime during this month what you have been seeking all year long.

You can go ahead now with more determination, and what you want to do should be clear and certain. However, for the next three months, the final months of this closing cycle, you may find that you are marking time, conscious of a few disappointments, or at least you might feel some sorrow for what you have given up or finished, even though the necessity was there.

Life is now moving forward and you should plan for the future and make ready to meet a new life, new interests, with a stepping up of your ambitions. There will be new opportunities and a new outlook on life, just around the corner. You may well be surprisingly emotional, doing much soul searching and much thinking and remembering, but the past must be put behind you in order that the new may be open and clear.

This has not been an ordinary year, but one of drama, feeling, color, and you have had experiences, emotional, even losses, that have required much of you to be giving, and understanding. It has not been and is not now time to be selfish or personal.

This is the time where you keep on moving forward and do not dwell on the past. While all the previous months may seem like an emotional seesaw, keep positive and see your glass is half full as opposed to half empty. Take care.`,
    October: `You may be feeling a sense of relief and perhaps release during this month and you will know what you are going to do, and should be busy about it in many ways.

This is the time where moving forward is the only really good option you have. Holding on to the past, whether it be old projects or associations, business or personal, that have no more relevance for you, will be detrimental for your well-being.

New interests, new associations, and something helpful and beneficial through others are present. You might even be in a different organization or environment. This is a new start and it is possible you may also be marking time, while plans develop because others have something to say or are in charge, so cooperate willingly during this time.

Use this time to keep yourself healthy and fit, resting regularly, for this year of emotional endings seems to suck your energy levels and you may feel depleted, and physically worn down. Your growth during this time is in your compassion and willingness to do internal, mental and material housecleaning, so you can move into the next phase of your life with a clean slate.

Enjoy life and prepare quietly for the future until January. Next year will be just the opposite from this year. This year, life takes hold, but next year you must take the reins and get things done, so enjoy the remainder of this year.

Right now, mutual benefit is the keynote of the month, giving and receiving from others or someone in particular. The year should end with special interests, and on the whole be very good. So take the time to be thankful for all that you have achieved, the lessons you learned as they helped shape you into the person you are today.`,
    November: `November is here and the wind of the year has gone from your sails. Take time to stop, think and reflect on everything that has gone on around you, and just sit tight.

This may be an interesting time, associating and communicating with others, and you may even be dependent on others to rally around you, help lift your spirits and be there for you, while you wait for time to clear the way.

Your health and the state of your mind should be part of your focus right now. This will include some kind of exercise routine, even if you are simply going for a walk, this will help clear the layers of fog that seem to hang over you at this time.

Take this month patiently and without undue stress, and quietly hold to your plans and desires, even though it may seem to you that others test your patience, trying to force you against your will. They do not completely understand where your thinking is at, and this is where communication is a necessity.

You are at the end of a closing cycle, so be like Spock from Star Trek and be logical in your thinking. "I will, until" will be your new motto, and even though there is much going on under the surface, time will reveal it all. Overall for you, November should be generally pleasant, even quiet for you, waiting for new ideas to evolve while someone helping or sharing your interests could be of assistance. You may meet old friends and renew old acquaintances, so take this time to enjoy, because next year will rock for you.`,
    December: `December has rolled around, and strangely enough you should have a happy and joyful Christmas. This will really be up to you, your positive thinking, and affirmative energy. This is what will create the kind of Christmas you have. This is really a holiday month, the time to do pleasurable things, be around people that you trust, and that inspire you. Take time to go away with friends or family if this is what you would like to do. If you choose to wallow in self-pity and feel that the whole world is against you, then that will be so. The attitude and feelings of this month are entirely up to you and what you do. This will be the last month where you can sit back, chill, enjoy yourself, by doing just what you want, as next month you will get busy. So take the time to re-energize yourself, get out there and celebrate the holiday period and have fun.

If you desire to take a trip for a change of scenery, or just for the heck of it, do so, but join with friends that you trust. Be creative and constructive and help others to enjoy life, as there is much to gain in the way of friendship and pleasure, and by giving to others.

Opportunities may present themselves to you this month, with the ability to express your talents and capabilities in pleasant and fortunate ways. Discussions, social gatherings and seminars may prove interesting and lead to further opportunities.

Just before you enter the New Year, you should be ready to take a step forward, leave the past behind you, and move toward a more permanent plan for building your future, now that so much is cleared up and settled. Enjoy yourself at this time and keep moving onward.`
  },
};

/* ─────────────────────────────────────────────────────────
   STATE MACHINE
   ───────────────────────────────────────────────────────── */
const AppState = {
  current: 'form',

  /** Allowed transitions */
  transitions: {
    form: ['loading'],
    loading: ['results'],
    results: ['form'],
  },

  go(next) {
    if (!this.transitions[this.current]?.includes(next)) {
      console.warn(`Invalid transition: ${this.current} → ${next}`);
      return;
    }
    this.current = next;
    App.render(next);
  },
};

/* ─────────────────────────────────────────────────────────
   DOM REFS
   ───────────────────────────────────────────────────────── */
const DOM = {
  cardForm: document.getElementById('card-form'),
  cardLoading: document.getElementById('card-loading'),
  cardResults: document.getElementById('card-results'),
  form: document.getElementById('py-form'),
  firstName: document.getElementById('firstName'),
  middleName: document.getElementById('middleName'),
  lastName: document.getElementById('lastName'),
  dob: document.getElementById('dob'),
  email: document.getElementById('email'),
  loadingStatus: document.getElementById('loading-status'),
  resultsGreeting: document.getElementById('results-greeting'),
  pyNumber: document.getElementById('py-number'),
  pyLabel: document.getElementById('py-label'),
  pyYear: document.getElementById('py-year'),
  typewriterText: document.getElementById('typewriter-text'),
  twCursor: document.getElementById('tw-cursor'),
  salesSection: document.getElementById('sales-section'),
  servicesSection: document.getElementById('services-section'),
  monthlyAccordion: document.getElementById('monthly-accordion'),
  monthlyList: document.getElementById('monthly-list'),
  restartBtn: document.getElementById('restart-btn'),
  qrImg: document.getElementById('qr-img'),
  footerYear: document.getElementById('footer-year'),
  threadDraw: document.querySelector('.thread-draw'),
};

/* ─────────────────────────────────────────────────────────
   CALCULATION
   ───────────────────────────────────────────────────────── */
function sumDigits(n) {
  return String(n).split('').reduce((acc, d) => acc + parseInt(d, 10), 0);
}

function reduceToSingle(n) {
  let v = n;
  while (v > 9) v = sumDigits(v);
  return v;
}

function calcPersonalYear(dob) {
  const [year, month, day] = dob.split('-').map(Number);
  const currentYear = new Date().getFullYear();
  const total = month + day + sumDigits(currentYear);
  return { py: reduceToSingle(total), currentYear };
}

/* ─────────────────────────────────────────────────────────
   VALIDATION
   ───────────────────────────────────────────────────────── */
function clearError(input, errorEl) {
  input.classList.remove('is-error');
  errorEl.textContent = '';
}

function setError(input, errorEl, msg) {
  input.classList.add('is-error');
  errorEl.textContent = msg;
  input.focus();
  return false;
}

function validateForm() {
  let valid = true;

  // First name
  const fnErr = document.getElementById('firstName-error');
  clearError(DOM.firstName, fnErr);
  if (!DOM.firstName.value.trim()) {
    setError(DOM.firstName, fnErr, 'Please enter your first name.');
    valid = false;
  }

  // Last name
  const lnErr = document.getElementById('lastName-error');
  clearError(DOM.lastName, lnErr);
  if (!DOM.lastName.value.trim()) {
    if (valid) setError(DOM.lastName, lnErr, 'Please enter your last name.');
    else lnErr.textContent = 'Please enter your last name.';
    DOM.lastName.classList.add('is-error');
    valid = false;
  }

  // DOB
  const dobErr = document.getElementById('dob-error');
  clearError(DOM.dob, dobErr);
  if (!DOM.dob.value) {
    if (valid) setError(DOM.dob, dobErr, 'Please enter your date of birth.');
    else dobErr.textContent = 'Please enter your date of birth.';
    DOM.dob.classList.add('is-error');
    valid = false;
  }

  // Email
  const emailErr = document.getElementById('email-error');
  clearError(DOM.email, emailErr);
  const emailVal = DOM.email.value.trim();
  if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
    if (valid) setError(DOM.email, emailErr, 'Please enter a valid email address.');
    else emailErr.textContent = 'Please enter a valid email address.';
    DOM.email.classList.add('is-error');
    valid = false;
  }

  return valid;
}

/* ─────────────────────────────────────────────────────────
   TYPEWRITER ENGINE
   Uses requestAnimationFrame for smooth rendering.
   Returns a cancel function.
   ───────────────────────────────────────────────────────── */
function typewriterWrite(fullText, containerEl, cursorEl, onComplete) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Render as paragraphs
  const paragraphs = fullText.split(/\n\n+/).map(p => p.trim()).filter(Boolean);

  if (prefersReduced) {
    // Instant render
    containerEl.innerHTML = paragraphs.map(p => `<p>${escapeHTML(p)}</p>`).join('');
    if (cursorEl) cursorEl.classList.add('hidden-cursor');
    if (onComplete) onComplete();
    return () => { };
  }

  // Build flat character stream with paragraph markers
  const chars = [];
  paragraphs.forEach((p, pi) => {
    [...p].forEach(ch => chars.push({ ch, para: pi }));
    if (pi < paragraphs.length - 1) chars.push({ ch: null, para: pi, isBreak: true });
  });

  // Pre-create paragraph elements
  const pEls = paragraphs.map(() => {
    const el = document.createElement('p');
    return el;
  });
  containerEl.innerHTML = '';
  pEls.forEach(el => containerEl.appendChild(el));

  let idx = 0;
  let lastTime = null;
  let rafId = null;
  let cancelled = false;

  // Speed: ms per character (3ms = fast premium feel)
  const BASE_SPEED = 3;
  const PAUSE_PUNCT = { '.': 30, '!': 30, '?': 30, ',': 10, ';': 12, ':': 12 };

  function getDelay(ch) {
    return PAUSE_PUNCT[ch] || BASE_SPEED;
  }

  function step(ts) {
    if (cancelled) return;
    if (!lastTime) lastTime = ts;

    const elapsed = ts - lastTime;

    if (idx >= chars.length) {
      if (cursorEl) cursorEl.classList.add('hidden-cursor');
      if (onComplete) onComplete();
      return;
    }

    const item = chars[idx];
    const delay = item.isBreak ? 100 : getDelay(item.ch);

    if (elapsed >= delay) {
      lastTime = ts;
      if (!item.isBreak && item.ch !== null) {
        pEls[item.para].textContent += item.ch;
      }
      idx++;
    }

    rafId = requestAnimationFrame(step);
  }

  rafId = requestAnimationFrame(step);

  return function cancel() {
    cancelled = true;
    if (rafId) cancelAnimationFrame(rafId);
  };
}

function escapeHTML(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* ─────────────────────────────────────────────────────────
   QR CODE (frontend-only, via Google Chart API pattern)
   ───────────────────────────────────────────────────────── */
function generateQR(url) {
  const size = 140;
  // Using qrserver.com (free, no JS dependency)
  const apiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(url)}&color=4B0082&bgcolor=ffffff&margin=2`;
  DOM.qrImg.src = apiUrl;
}

/* ─────────────────────────────────────────────────────────
   LOADING ANIMATION
   ───────────────────────────────────────────────────────── */
function runLoadingSequence(onDone) {
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TOTAL_MS = 3500;
  const INTERVAL_MS = 800;

  let idx = 0;

  if (prefersReduced) {
    DOM.loadingStatus.textContent = LOADING_LINES[LOADING_LINES.length - 1];
    setTimeout(onDone, 400);
    return;
  }

  DOM.loadingStatus.textContent = LOADING_LINES[0];
  const iv = setInterval(() => {
    idx = (idx + 1) % LOADING_LINES.length;
    DOM.loadingStatus.textContent = LOADING_LINES[idx];
  }, INTERVAL_MS);

  setTimeout(() => {
    clearInterval(iv);
    onDone();
  }, TOTAL_MS);
}

/* ─────────────────────────────────────────────────────────
   CARD TRANSITION HELPERS
   ───────────────────────────────────────────────────────── */
function hideCard(card, cb) {
  card.classList.add('card-exit');
  card.addEventListener('animationend', () => {
    card.classList.add('hidden');
    card.classList.remove('card-exit');
    if (cb) cb();
  }, { once: true });
}

function showCard(card) {
  card.classList.remove('hidden');
  card.classList.add('card-enter');
  card.addEventListener('animationend', () => {
    card.classList.remove('card-enter');
  }, { once: true });
}

/* ─────────────────────────────────────────────────────────
   DRAW RESULTS THREAD ANIMATION
   ───────────────────────────────────────────────────────── */
function animateResultThread() {
  const thread = DOM.threadDraw;
  if (!thread) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    thread.style.strokeDashoffset = '0';
    return;
  }
  thread.style.strokeDashoffset = '700';
  // Trigger via small RAF delay so CSS transition kicks in
  requestAnimationFrame(() => {
    thread.style.transition = 'stroke-dashoffset 1.8s cubic-bezier(0.2, 0.9, 0.2, 1) 0.2s';
    thread.style.strokeDashoffset = '0';
  });
}

/* ─────────────────────────────────────────────────────────
   APP CONTROLLER
   ───────────────────────────────────────────────────────── */
const App = {
  userData: null,
  pyResult: null,
  cancelTypewriter: null,

  init() {
    DOM.footerYear.textContent = new Date().getFullYear();
    DOM.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.handleFormSubmit();
    });
    DOM.restartBtn.addEventListener('click', () => this.restart());

    // Inline validation on blur
    [DOM.firstName, DOM.lastName, DOM.dob, DOM.email].forEach(input => {
      input.addEventListener('blur', () => {
        if (input === DOM.email) {
          const err = document.getElementById('email-error');
          clearError(input, err);
          if (input.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
            input.classList.add('is-error');
            err.textContent = 'Please enter a valid email address.';
          }
        } else {
          const errId = input.id + '-error';
          const errEl = document.getElementById(errId);
          if (errEl && !input.value.trim()) {
            // Only flag after blur if there was a prior error state
          } else if (errEl) {
            clearError(input, errEl);
          }
        }
      });

      input.addEventListener('input', () => {
        const errId = input.id + '-error';
        const errEl = document.getElementById(errId);
        if (errEl && input.classList.contains('is-error') && input.value.trim()) {
          clearError(input, errEl);
        }
      });
    });
  },

  handleFormSubmit() {
    if (!validateForm()) return;

    // Capture data
    this.userData = {
      firstName: DOM.firstName.value.trim(),
      middleName: DOM.middleName.value.trim(),
      lastName: DOM.lastName.value.trim(),
      dob: DOM.dob.value,
      email: DOM.email.value.trim(),
    };
    this.pyResult = calcPersonalYear(this.userData.dob);

    AppState.go('loading');
  },

  render(state) {
    if (state === 'loading') {
      this.showLoading();
    } else if (state === 'results') {
      this.showResults();
    } else if (state === 'form') {
      this.showForm();
    }
  },

  showLoading() {
    hideCard(DOM.cardForm, () => {
      showCard(DOM.cardLoading);
      runLoadingSequence(() => AppState.go('results'));
    });
  },

  showResults() {
    const { py, currentYear } = this.pyResult;
    const { firstName } = this.userData;

    // Populate static content
    DOM.resultsGreeting.textContent = `Hello ${firstName},`;
    DOM.pyNumber.textContent = py;
    DOM.pyYear.textContent = currentYear;

    // Reset typewriter area
    DOM.typewriterText.innerHTML = '';
    DOM.twCursor.classList.remove('hidden-cursor');

    // Reset sales section
    DOM.salesSection.classList.add('hidden');

    // Reset services section
    DOM.servicesSection.classList.add('hidden');

    // Reset monthly accordion
    DOM.monthlyAccordion.classList.add('hidden');
    DOM.monthlyList.innerHTML = '';

    hideCard(DOM.cardLoading, () => {
      showCard(DOM.cardResults);
      animateResultThread();

      const description = PY_DESCRIPTIONS[py] || 'Your Personal Year holds unique energy. Consult a numerologist for a full reading.';

      // Typewriter
      if (this.cancelTypewriter) this.cancelTypewriter();
      this.cancelTypewriter = typewriterWrite(
        description,
        DOM.typewriterText,
        DOM.twCursor,
        () => {
          // After typewriter, reveal accordion then sales
          setTimeout(() => {
            buildMonthlyAccordion(py);
            setTimeout(() => this.revealSales(), 800);
          }, 600);
        }
      );
    });
  },

  revealSales() {
    generateQR(SQUARE_PAYMENT_LINK_URL);
    DOM.salesSection.classList.remove('hidden');
    // After sales, reveal services
    setTimeout(() => {
      DOM.servicesSection.classList.remove('hidden');
    }, 600);
    // Scroll into view smoothly
    setTimeout(() => {
      DOM.salesSection.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  },

  showForm() {
    if (this.cancelTypewriter) {
      this.cancelTypewriter();
      this.cancelTypewriter = null;
    }

    hideCard(DOM.cardResults, () => {
      // Reset thread
      if (DOM.threadDraw) {
        DOM.threadDraw.style.transition = 'none';
        DOM.threadDraw.style.strokeDashoffset = '700';
      }
      // Reset accordion + services
      DOM.monthlyList.innerHTML = '';
      DOM.monthlyAccordion.classList.add('hidden');
      DOM.servicesSection.classList.add('hidden');
      DOM.form.reset();
      showCard(DOM.cardForm);
      DOM.firstName.focus();
    });
  },

  restart() {
    AppState.go('form');
  },
};

/* ─────────────────────────────────────────────────────────
   MONTHLY ACCORDION BUILDER  (modal popup on click)
   ───────────────────────────────────────────────────────── */
const MonthModal = {
  overlay: null,
  closeBtn: null,
  isOpen: false,

  init() {
    this.overlay = document.getElementById('month-modal-overlay');
    this.closeBtn = document.getElementById('month-modal-close');
    if (!this.overlay) return;

    // Close on X button
    this.closeBtn.addEventListener('click', () => this.close());

    // Close on backdrop click
    this.overlay.addEventListener('click', (e) => {
      if (e.target === this.overlay) this.close();
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isOpen) this.close();
    });
  },

  open(monthName, num, bodyHTML) {
    document.getElementById('month-modal-num').textContent = num;
    document.getElementById('month-modal-title').textContent = monthName;
    document.getElementById('month-modal-body').innerHTML = bodyHTML;

    this.overlay.classList.remove('hidden', 'is-closing');
    this.isOpen = true;
    document.body.style.overflow = 'hidden';
    // Focus close button for accessibility
    requestAnimationFrame(() => this.closeBtn.focus());
  },

  close() {
    if (!this.isOpen) return;
    this.overlay.classList.add('is-closing');
    this.isOpen = false;
    document.body.style.overflow = '';
    this.overlay.addEventListener('animationend', () => {
      this.overlay.classList.add('hidden');
      this.overlay.classList.remove('is-closing');
    }, { once: true });
  },
};

function buildMonthlyAccordion(py) {
  const list = DOM.monthlyList;
  const monthData = PM_DESCRIPTIONS[py] || {};
  list.innerHTML = '';

  MONTHS.forEach((monthName, idx) => {
    const text = monthData[monthName] || 'Guidance for this month coming soon.';
    const num = String(idx + 1).padStart(2, '0');

    // Build paragraphs
    const paragraphs = text.split(/\n\n+/).map(p => p.trim()).filter(Boolean);
    const bodyHTML = paragraphs.map(p => `<p>${escapeHTML(p)}</p>`).join('');

    const item = document.createElement('div');
    item.className = 'month-item';
    item.setAttribute('role', 'listitem');

    item.innerHTML = `
      <button class="month-trigger" aria-haspopup="dialog" id="month-btn-${idx}">
        <span class="month-trigger__label">
          <span class="month-trigger__num">${num}</span>
          <span>${monthName}</span>
        </span>
        <span class="month-trigger__arrow" aria-hidden="true">
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M5 2L10 7L5 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </span>
      </button>`;

    item.querySelector('.month-trigger').addEventListener('click', () => {
      MonthModal.open(monthName, num, bodyHTML);
    });

    list.appendChild(item);
  });

  // Reveal the accordion section
  DOM.monthlyAccordion.classList.remove('hidden');
  setTimeout(() => {
    DOM.monthlyAccordion.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, 150);
}

/* ─────────────────────────────────────────────────────────
   PAYMENT HANDLER
   ───────────────────────────────────────────────────────── */
function handlePayment() {
  // Ill PASTE SQUARE PAYMENT LINK HERE LATER
  if (!SQUARE_PAYMENT_LINK_URL || SQUARE_PAYMENT_LINK_URL === 'PASTE_YOUR_SQUARE_PAYMENT_LINK_HERE') {
    alert('Payment link coming soon! Please contact us directly.');
    return;
  }
  window.open(SQUARE_PAYMENT_LINK_URL, '_blank', 'noopener,noreferrer');
}

/* ─────────────────────────────────────────────────────────
   BOOT
   ───────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  MonthModal.init();
  App.init();
});

/* ─────────────────────────────────────────────────────────
   SERVICE ENQUIRY HANDLER
   ───────────────────────────────────────────────────────── */
function handleServiceInquiry(serviceName) {
  const subject = encodeURIComponent(`Enquiry: ${serviceName}`);
  const body = encodeURIComponent(
    `Hi,\n\nI'm interested in the "${serviceName}" service.\n\nPlease send me more information.\n\nThank you!`
  );
  window.location.href = `mailto:YOUR_EMAIL@example.com?subject=${subject}&body=${body}`;
}

/* ─────────────────────────────────────────────────────────
   FIRST NAME INSIGHT — LETTROLOGY KEY
   1:A,J,S  2:B,K,T  3:C,L,U  4:D,M,V  5:E,N,W
   6:F,O,X  7:G,P,Y  8:H,Q,Z  9:I,R
   ───────────────────────────────────────────────────────── */
const LETTROLOGY_MAP = {
  A: 1, J: 1, S: 1, B: 2, K: 2, T: 2, C: 3, L: 3, U: 3, D: 4, M: 4, V: 4, E: 5, N: 5, W: 5,
  F: 6, O: 6, X: 6, G: 7, P: 7, Y: 7, H: 8, Q: 8, Z: 8, I: 9, R: 9,
};

const FN_DESCRIPTIONS = {
  1: {
    personality: `This person is like a dynamic problem-solver and leader. They're not afraid of challenges and see problems as puzzles to solve. They might come across as confident or assertive, but it's because they're driven to get things done right. Their mind is sharp, and they quickly figure out plans to overcome obstacles. They're hands-on learners, gaining experience through trial and error. In leadership roles, entrepreneurship, or independent tasks, they shine. However, they should be mindful not to rush in without being fully prepared and to listen to others' advice, especially from those with more experience in a particular field. Overall, they're a proactive, determined, and innovative individual.`,
    befriend: `Befriending this person involves showing appreciation for their proactive and problem-solving nature. Start by expressing interest in their ideas and initiatives. Compliment their leadership skills and acknowledge the positive impact they make. Engage in conversations that allow them to share their experiences and insights, as they enjoy discussing their learnings and challenges. Being straightforward and genuine in your interactions will build trust. Share your own ideas and experiences, fostering a sense of mutual exchange. They appreciate friends who are reliable and can keep up with their energetic approach to life. While they value action, don't hesitate to inject a bit of humor into your interactions — it can be a good way to lighten the mood and make the friendship more enjoyable. Overall, being supportive, reliable, and sharing common goals will likely strengthen your bond with this dynamic individual.`,
  },
  2: {
    personality: `This person is really good at paying attention to details and making things fair. They work carefully and don't rush because they believe in the saying "haste makes waste." Even though they might seem a bit quiet or reserved, they can actually handle unique and creative projects. They're great at working with a team and adding value to the group. Sometimes, they might be into religious stuff, or they might not believe in anything spiritual at all. Overall, they prefer peaceful friendships and enjoy activities that make them think or help others with advice.`,
    befriend: `To be friends with them, show that you appreciate their careful and fair way of doing things. Talk about shared interests and be supportive. Avoid being too loud or pushy. They like friends who enjoy calm and thoughtful activities. Creating a space for nice conversations will make them feel comfortable and valued.`,
  },
  3: {
    personality: `This name reflects a bright, outgoing personality interested in communication, arts, and sports. Socializing in moderation is essential to prevent becoming too loud or regretting actions. They channel creativity through various means like arts, writing, or sports. Initiating friendships easily, they may be cautious initially due to clashes with opposing personalities. The name radiates qualities of vibrancy, love, and fun, forming a colorful fashion statement in appearance and personality.`,
    befriend: `Befriending them involves appreciating their vibrant nature. Show interest in their creative pursuits and engage in light-hearted conversations. Be supportive and understanding, especially during cautious moments. Avoid conflicts and authoritative taunts, creating a space for comfortable and enjoyable interactions.`,
  },
  4: {
    personality: `Practical and loyal, they value solid friendships and systematic careers. Dedicated and hardworking, they seek appreciation and fair compensation. In a world where not everyone cares, they may feel undervalued, impacting their approach to work and lifestyle. Sensitive yet non-forgiving when hurt, they find communication challenging when others don't grasp their structured ideas.`,
    befriend: `Befriending involves recognizing their practicality, appreciating hard work, and providing clear communication. Be understanding during sensitive moments and avoid unnecessary pressure. Genuine interactions will build trust for a meaningful friendship.`,
  },
  5: {
    personality: `This individual thrives in diverse social environments, enjoying both work and play. Quick-witted and adaptable, they excel in roles involving teaching, sales, and communication. However, they must manage their tendency to bend the truth for personal gain. Time management is crucial, but if mastered, they can achieve financial success and widespread popularity.`,
    befriend: `Building a friendship involves appreciating their hospitable nature while encouraging effective time management. Be aware of their quick thinking and guide them towards honesty in interactions. Supporting their endeavors can lead to a fulfilling and lasting friendship.`,
  },
  6: {
    personality: `Compassionate and strong-willed, this person believes deeply in their approach to tasks. Often seen as authoritative, they excel in roles with control over others, such as supervision. While they delegate effectively, their direct communication style may be misunderstood. They seek to improve the quality of life for themselves and those around them, excelling in administrative roles.`,
    befriend: `Approaching this individual involves recognizing their desire to enhance the quality of life. Appreciate their organizational skills and warmth. While they may seem forceful, understanding their nurturing nature can lead to a strong and supportive friendship.`,
  },
  7: {
    personality: `A deep thinker with an inquisitive mind, this person values knowledge and understanding. Often seen as reserved, they prefer quality in all aspects of life. Intellectual pursuits, nature, and individual endeavors align with their interests. Sevens enjoy autonomy and excel in roles involving problem-solving and creativity.`,
    befriend: `Building a connection involves recognizing their appreciation for quality and intellectual discussions. Be patient and allow them space for their thoughtful nature. Engaging in topics of depth and shared interests can lead to a meaningful friendship.`,
  },
  8: {
    personality: `Representing authority, this individual is direct and assertive. They excel in leadership roles, displaying strength and determination. While authoritative, they must be mindful not to become overly bullish. Inner turmoil can affect them deeply, and they may need support in addressing their hidden emotions.`,
    befriend: `Approaching this person involves acknowledging their strength and respecting their direct communication style. Recognize their desire for equality and be genuine in your interactions. Offering support during challenging times can lead to a lasting and meaningful friendship.`,
  },
  9: {
    personality: `Understanding and compassionate, the individual with this name cares deeply about others and the world. Sensitive to emotions, they may possess intuitive qualities. However, they must avoid becoming overly entangled in others' problems. Their purpose lies in helping people become strong and independent.`,
    befriend: `Connecting with them involves appreciating their compassion and ethical values. Encourage their desire to empower others. Recognize the importance of teaching self-sufficiency and supporting their efforts to bring positive change to the world.`,
  },
};

/* ── Calculation ────────────────────────── */
function calcFirstNameNumber(name) {
  const letters = name.toUpperCase().replace(/[^A-Z]/g, '').split('');
  if (!letters.length) return null;
  const total = letters.reduce((sum, ch) => sum + (LETTROLOGY_MAP[ch] || 0), 0);
  let v = total;
  while (v > 9) v = String(v).split('').reduce((s, d) => s + parseInt(d, 10), 0);
  return v;
}

/* ── Modal Open / Close / Reset ─────────── */
function openFirstNameModal() {
  const overlay = document.getElementById('fn-modal-overlay');
  overlay.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  resetFirstNameModal();
  setTimeout(() => { const inp = document.getElementById('fn-name-input'); if (inp) inp.focus(); }, 80);
  overlay.addEventListener('click', function onBd(e) {
    if (e.target === overlay) { closeFirstNameModal(); overlay.removeEventListener('click', onBd); }
  });
}

function closeFirstNameModal() {
  document.getElementById('fn-modal-overlay').classList.add('hidden');
  document.body.style.overflow = '';
}

function resetFirstNameModal() {
  document.getElementById('fn-step-input').classList.remove('hidden');
  document.getElementById('fn-step-results').classList.add('hidden');
  const inp = document.getElementById('fn-name-input');
  if (inp) { inp.value = ''; inp.focus(); }
  const err = document.getElementById('fn-name-error');
  if (err) err.textContent = '';
}

function calculateFirstName() {
  const inp = document.getElementById('fn-name-input');
  const err = document.getElementById('fn-name-error');
  const name = (inp.value || '').trim();

  if (!name) { err.textContent = 'Please enter a first name.'; inp.focus(); return; }
  if (!/[A-Za-z]/.test(name)) { err.textContent = 'Please enter a name using letters.'; inp.focus(); return; }
  err.textContent = '';

  const num = calcFirstNameNumber(name);
  if (!num || !FN_DESCRIPTIONS[num]) { err.textContent = 'Could not calculate — please check the name.'; return; }

  const desc = FN_DESCRIPTIONS[num];
  const displayName = name.charAt(0).toUpperCase() + name.slice(1).toLowerCase();

  document.getElementById('fn-result-name-heading').textContent = `Insight for ${displayName}`;
  document.getElementById('fn-result-sub').textContent = `First Name Vibration — Lettrology Reading`;
  document.getElementById('fn-result-personality').textContent = desc.personality;
  document.getElementById('fn-result-befriend').textContent = desc.befriend;

  document.getElementById('fn-step-input').classList.add('hidden');
  document.getElementById('fn-step-results').classList.remove('hidden');
}

// Escape to close
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const overlay = document.getElementById('fn-modal-overlay');
    if (overlay && !overlay.classList.contains('hidden')) closeFirstNameModal();
  }
});

// Enter to submit in name field
document.addEventListener('DOMContentLoaded', () => {
  const inp = document.getElementById('fn-name-input');
  if (inp) inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') calculateFirstName(); });
});

