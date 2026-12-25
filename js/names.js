/*
  Names in Bangla. A small dictionary for names people actually bring to our
  events, then a phonetic guess for everything else. It is a guess, and the page
  says so: the Bangla box can be edited.
*/
(function () {
  'use strict';
  // name, space, Bangla. One entry between bars.
  var KNOWN = Object.create(null);
  [
    'aarav আরভ|aaron অ্যারন|abby অ্যাবি|abdi আব্দি|abdul আব্দুল|abdullah আব্দুল্লাহ|abigail অ্যাবিগেইল|abir আবির|adam অ্যাডাম|adib আদিব|adil আদিল',
    'aditi অদিতি|aditya আদিত্য|adnan আদনান|afia আফিয়া|afif আফিফ|afra আফরা|afrin আফরিন|afroza আফরোজা|afsana আফসানা|ahmad আহমাদ|ahmed আহমেদ|ahsan আহসান',
    'aisha আয়েশা|akash আকাশ|akhter আখতার|akib আকিব|akram আকরাম|akshay অক্ষয়|akter আক্তার|al আল|alam আলম|alamgir আলমগীর|alex অ্যালেক্স',
    'alexander আলেকজান্ডার|alexis অ্যালেক্সিস|ali আলী|alice অ্যালিস|alif আলিফ|alim আলিম|alison অ্যালিসন|allison অ্যালিসন|amanda আমান্ডা|amin আমিন',
    'amina আমিনা|amir আমির|amit অমিত|amrita অমৃতা|amy এমি|ananth অনন্ত|ananya অনন্যা|anas আনাস|anderson অ্যান্ডারসন|andrea আন্দ্রেয়া|andrew অ্যান্ড্রু',
    'angela অ্যাঞ্জেলা|anik অনিক|anika আনিকা|anindita অনিন্দিতা|anisa আনিসা|anisur আনিসুর|anjali অঞ্জলি|ankit অঙ্কিত|ankita অঙ্কিতা|ankur অঙ্কুর|ann অ্যান',
    'anna আনা|anne অ্যান|antara অন্তরা|anthony অ্যান্টনি|anup অনুপ|anwar আনোয়ার|aparna অপর্ণা|april এপ্রিল|apu অপু|aria আরিয়া|arif আরিফ|aritra অরিত্র',
    'arjun অর্জুন|arnab অর্ণব|arpita অর্পিতা|asad আসাদ|asha আশা|ashik আশিক|ashikur আশিকুর|ashley অ্যাশলি|ashraf আশরাফ|asif আসিফ|asma আসমা|atik আতিক',
    'atiqur আতিকুর|audrey অড্রি|austin অস্টিন|ava এভা|avik অভীক|ayan অয়ন|ayesha আয়েশা|ayon অয়ন|azad আজাদ|aziz আজিজ|azmain আজমাইন|babu বাবু|badhon বাঁধন',
    'banerjee ব্যানার্জী|bangladesh বাংলাদেশ|barbara বারবারা|barua বড়ুয়া|bashir বশির|begum বেগম|bella বেলা|ben বেন|benjamin বেঞ্জামিন|beth বেথ|bijoy বিজয়',
    'bilkis বিলকিস|bin বিন|bipasha বিপাশা|biplob বিপ্লব|bishwanath বিশ্বনাথ|bishwas বিশ্বাস|biswas বিশ্বাস|bithi বীথি|bjorn বিয়র্ন|blake ব্লেক|bob বব',
    'bose বসু|brad ব্র্যাড|brandon ব্র্যান্ডন|brian ব্রায়ান|bristi বৃষ্টি|brittany ব্রিটানি|brooke ব্রুক|brown ব্রাউন|bruce ব্রুস|bryan ব্রায়ান',
    'caleb ক্যালেব|cameron ক্যামেরন|carlos কার্লোস|caroline ক্যারোলাইন|catherine ক্যাথরিন|chakrabarti চক্রবর্তী|chakraborty চক্রবর্তী|chandra চন্দ্র',
    'charles চার্লস|charlie চার্লি|charlotte শার্লট|chase চেইস|chatterjee চ্যাটার্জী|chen চেন|chloe ক্লোয়ি|choudhury চৌধুরী|chowdhuri চৌধুরী',
    'chowdhury চৌধুরী|chris ক্রিস|christian ক্রিশ্চিয়ান|christina ক্রিস্টিনা|christine ক্রিস্টিন|christopher ক্রিস্টোফার|claire ক্লেয়ার|cody কোডি|cole কোল',
    'colin কলিন|connor কনর|courtney কোর্টনি|craig ক্রেইগ|crystal ক্রিস্টাল|daniel ড্যানিয়েল|danielle ড্যানিয়েল|das দাস|dave ডেভ|david ডেভিড|deb দেব',
    'debnath দেবনাথ|deborah ডেবোরা|deepak দীপক|dennis ডেনিস|derek ডেরেক|dewan দেওয়ান|dey দে|dhaka ঢাকা|dhruba ধ্রুব|dhrubo ধ্রুব|diana ডায়ানা|dibya দিব্য',
    'dilruba দিলরুবা|dipa দীপা|dipanjan দীপাঞ্জন|dipankar দীপঙ্কর|dipti দীপ্তি|disha দিশা|divya দিব্যা|dola দোলা|dominic ডমিনিক|donald ডোনাল্ড|donna ডোনা',
    'dorothy ডরোথি|doug ডাগ|douglas ডগলাস|durga দুর্গা|dutta দত্ত|dylan ডিলান|ed এড|edward এডওয়ার্ড|ehsan এহসান|eleanor এলিনর|elijah এলাইজা',
    'elizabeth এলিজাবেথ|ella এলা|ellen এলেন|emily এমিলি|emma এমা|emon ইমন|eric এরিক|erica এরিকা|erik এরিক|erika এরিকা|erin এরিন|eshita ঈশিতা|ethan ইথান',
    'eva ইভা|evan ইভান|fahad ফাহাদ|fahim ফাহিম|fahmida ফাহমিদা|faisal ফয়সাল|faith ফেইথ|faiza ফাইজা|farah ফারাহ|farhan ফারহান|farid ফরিদ|farida ফরিদা',
    'fariha ফারিহা|faruk ফারুক|faruque ফারুক|farzana ফারজানা|fatema ফাতেমা|fatima ফাতিমা|fatuma ফাতুমা|ferdous ফেরদৌস|fiona ফিওনা|firoz ফিরোজ|foysal ফয়সাল',
    'frank ফ্র্যাঙ্ক|gabriel গ্যাব্রিয়েল|gary গ্যারি|gavin গ্যাভিন|genevieve জেনেভিভ|george জর্জ|ghosh ঘোষ|gloria গ্লোরিয়া|golam গোলাম|goldy গোল্ডি',
    'gopher গোফার|grace গ্রেস|greg গ্রেগ|gregory গ্রেগরি|gupta গুপ্ত|habib হাবিব|habiba হাবিবা|hafiz হাফিজ|hafsa হাফসা|haider হায়দার|hailey হেইলি',
    'hamid হামিদ|hannah হানা|haq হক|haque হক|hasan হাসান|hasib হাসিব|hasina হাসিনা|hassan হাসান|hayley হেইলি|heather হেদার|heidi হাইডি|helen হেলেন',
    'henry হেনরি|hiro হিরো|hodan হোদান|hope হোপ|hoque হক|hossain হোসেন|hridoy হৃদয়|humaira হুমায়রা|hunter হান্টার|hussain হুসাইন|ian ইয়ান|ibn ইবনে',
    'ibrahim ইব্রাহিম|iftekhar ইফতেখার|ikram ইকরাম|imon ইমন|imran ইমরান|imtiaz ইমতিয়াজ|iqbal ইকবাল|irfan ইরফান|irin আইরিন|isaac আইজ্যাক|isabella ইসাবেলা',
    'isaiah আইজায়া|ishaan ঈশান|ishan ঈশান|ishita ঈশিতা|ishrat ইশরাত|islam ইসলাম|ismail ইসমাইল|israt ইসরাত|ivy আইভি|jack জ্যাক|jackson জ্যাকসন|jacob জেকব',
    'jade জেড|jahan জাহান|jahangir জাহাঙ্গীর|jahid জাহিদ|jake জেক|jakir জাকির|jalal জালাল|jamal জামাল|james জেমস|jamie জেমি|jamil জামিল|jane জেন',
    'janet জ্যানেট|jannat জান্নাত|jannatul জান্নাতুল|jarin জারিন|jasim জসিম|jasmine জেসমিন|jason জেসন|jeff জেফ|jeffrey জেফ্রি|jenna জেনা|jennifer জেনিফার',
    'jenny জেনি|jeremy জেরেমি|jerin জেরিন|jerry জেরি|jesmin জেসমিন|jesse জেসি|jessica জেসিকা|jill জিল|jin জিন|jisan জিসান|joan জোন|joanna জোয়ানা|joe জো',
    'joel জোয়েল|john জন|johnson জনসন|jon জন|jonah জোনা|jonathan জনাথন|jordan জর্ডান|jose হোসে|joseph জোসেফ|joshua জশুয়া|joy জয়|joya জয়া|juan হুয়ান',
    'jubayer জুবায়ের|judy জুডি|jui জুঁই|julia জুলিয়া|julie জুলি|june জুন|justin জাস্টিন|kabir কবির|kaiser কায়সার|kaitlyn কেটলিন|kamal কামাল|kamrul কামরুল',
    'kamrun কামরুন|kara কারা|karen ক্যারেন|karim করিম|karmakar কর্মকার|kate কেট|katherine ক্যাথরিন|kathleen ক্যাথলিন|kathryn ক্যাথরিন|katie কেটি|kavya কাব্য',
    'kawsar কাওসার|kayla কেইলা|kazi কাজী|keith কিথ|kelly কেলি|kelsey কেলসি|ken কেন|kenneth কেনেথ|kevin কেভিন|khadija খাদিজা|khaled খালেদ|khan খান',
    'khatun খাতুন|kim কিম|kimberly কিম্বারলি|kirsten কার্স্টেন|kristen ক্রিস্টেন|kristin ক্রিস্টিন|kristoffer ক্রিস্টোফার|kumar কুমার|kurt কার্ট|kyle কাইল',
    'labiba লাবিবা|laila লায়লা|lamia লামিয়া|lamisa লামিসা|larry ল্যারি|larson লারসন|laura লরা|lauren লরেন|leah লিয়া|lee লি|lena লেনা|leo লিও|levi লিভাই',
    'li লি|liam লিয়াম|lily লিলি|linda লিন্ডা|lindsay লিন্ডসে|lindsey লিন্ডসি|linh লিন|lisa লিসা|liton লিটন|litton লিটন|liu লিউ|logan লোগান|lor লোর',
    'lubna লুবনা|lucas লুকাস|lucy লুসি|luis লুইস|luke লুক|mackenzie ম্যাকেঞ্জি|madison ম্যাডিসন|maggie ম্যাগি|mahbub মাহবুব|mahbubur মাহবুবুর|mahfuz মাহফুজ',
    'mahfuza মাহফুজা|mahi মাহি|mahin মাহিন|mahir মাহির|mahmud মাহমুদ|mahmuda মাহমুদা|mahmudul মাহমুদুল|maisha মাইশা|majumder মজুমদার|mamun মামুন',
    'mandal মণ্ডল|manik মানিক|margaret মার্গারেট|maria মারিয়া|mariam মরিয়ম|marie মেরি|marissa মারিসা|mark মার্ক|martin মার্টিন|maruf মারুফ|marufa মারুফা',
    'mary মেরি|maryam মরিয়ম|mashrafe মাশরাফি|mason মেসন|masud মাসুদ|matt ম্যাট|matthew ম্যাথিউ|max ম্যাক্স|maya মায়া|md মোঃ|meera মীরা|megan মেগান',
    'meghla মেঘলা|mehedi মেহেদী|mehnaz মেহনাজ|mehrin মেহরিন|mei মেই|melissa মেলিসা|mia মিয়া|miah মিয়া|michael মাইকেল|michelle মিশেল|miguel মিগেল|mike মাইক',
    'miles মাইলস|miller মিলার|milon মিলন|mim মিম|mina মিনা|minh মিন|minneapolis মিনিয়াপোলিস|minnesota মিনেসোটা|miranda মিরান্ডা|mithila মিথিলা|mitra মিত্র',
    'mitu মিতু|mizan মিজান|mizanur মিজানুর|mohammad মোহাম্মদ|mohammed মোহাম্মদ|moin মঈন|molly মলি|momin মমিন|mondal মণ্ডল|monir মনির|morgan মরগান',
    'moshiur মশিউর|mostafa মোস্তফা|mou মৌ|moua মুয়া|moumita মৌমিতা|mousumi মৌসুমী|mubin মুবিন|muhammad মুহাম্মদ|mukherjee মুখার্জী|munir মুনির',
    'munira মুনিরা|muntaha মুনতাহা|musa মুসা|mushfiq মুশফিক|mustafa মুস্তাফা|mustafiz মুস্তাফিজ|nabil নাবিল|nabila নাবিলা|nadia নাদিয়া|naeem নাঈম',
    'nafis নাফিস|nafisa নাফিসা|nahar নাহার|nahid নাহিদ|naim নাঈম|naima নাইমা|najma নাজমা|najmul নাজমুল|nancy ন্যান্সি|nandini নন্দিনী|naomi নেওমি',
    'narayan নারায়ণ|nargis নার্গিস|nasif নাসিফ|nasir নাসির|nasrin নাসরিন|natalie নাটালি|natasha নাতাশা|nath নাথ|nathan নেথান|nawshin নওশীন|nayeem নাঈম',
    'nazmul নাজমুল|naznin নাজনীন|nazrul নজরুল|neha নেহা|neil নিল|nguyen নুয়েন|nicholas নিকোলাস|nick নিক|nicole নিকোল|nila নীলা|nilima নীলিমা|niloy নিলয়',
    'nina নিনা|nipa নিপা|nipu নিপু|nishat নিশাত|nishi নিশি|nizam নিজাম|noah নোয়া|noor নূর|nora নোরা|nowrin নওরিন|nowshin নওশীন|nur নূর|nurul নুরুল',
    'nusaiba নুসাইবা|nusrat নুসরাত|oikko ঐক্য|oishi ঐশী|oliver অলিভার|olivia অলিভিয়া|olson ওলসন|omar ওমর|oni অনি|onik অনিক|ony অনি|orpa অর্পা|owen ওয়েন',
    'oykko ঐক্য|paige পেইজ|pal পাল|park পার্ক|parker পার্কার|parna পর্ণা|parveen পারভীন|parvez পারভেজ|pat প্যাট|patel প্যাটেল|patrick প্যাট্রিক|paul পাল',
    'paula পলা|payel পায়েল|penelope পেনেলোপি|peter পিটার|peterson পিটারসন|pham ফাম|phil ফিল|philip ফিলিপ|piya পিয়া|piyal পিয়াল|poddar পোদ্দার|polash পলাশ',
    'pooja পূজা|pranto প্রান্ত|pritam প্রীতম|pritha পৃথা|prithvi পৃথ্বী|prithwi পৃথ্বী|priti প্রীতি|priya প্রিয়া|priyanka প্রিয়াঙ্কা|proma প্রমা',
    'promi প্রমি|prosenjit প্রসেনজিৎ|protity প্রতীতি|puja পূজা|purnima পূর্ণিমা|qazi কাজী|quinn কুইন|rabbi রাব্বি|rabeya রাবেয়া|rabiul রবিউল',
    'rachel র‍্যাচেল|rafi রাফি|rafid রাফিদ|rafiq রফিক|rafiqul রফিকুল|rafsan রাফসান|rahat রাহাত|rahim রহিম|rahman রহমান|rahul রাহুল|raihan রায়হান',
    'raihana রায়হানা|raisa রাইসা|raj রাজ|raju রাজু|rakhi রাখি|rakib রাকিব|rakibul রাকিবুল|rakin রাকিন|rana রানা|rasel রাসেল|rashed রাশেদ|rashid রশিদ',
    'rashida রাশিদা|ratri রাত্রি|ratul রাতুল|ravi রবি|ray রে|raya রায়া|rayhan রায়হান|razia রাজিয়া|razzak রাজ্জাক|rebecca রেবেকা|renee রেনে|reza রেজা',
    'rezaul রেজাউল|ria রিয়া|riad রিয়াদ|rich রিচ|richard রিচার্ড|riddhi ঋদ্ধি|rifat রিফাত|riley রাইলি|rima রিমা|rini রিনি|ritu ঋতু|rituparna ঋতুপর্ণা',
    'riya রিয়া|rizwan রিজওয়ান|rob রব|robert রবার্ট|robin রবিন|rohan রোহন|rohit রোহিত|rokeya রোকেয়া|roni রনি|rony রনি|rose রোজ|ross রস|roy রায়',
    'rubel রুবেল|rubina রুবিনা|ruhul রুহুল|rumana রুমানা|rumi রুমি|rupa রূপা|rupkatha রূপকথা|russell রাসেল|ruth রুথ|ryan রায়ান|saad সাদ|sabbir সাব্বির',
    'sabiha সাবিহা|sabina সাবিনা|sabrina সাবরিনা|sadat সাদাত|sadia সাদিয়া|sadman সাদমান|saeed সাঈদ|safwan সাফওয়ান|saha সাহা|saif সাইফ|saiful সাইফুল',
    'saifullah সাইফুল্লাহ|saima সায়মা|sajib সজীব|sajid সাজিদ|sajjad সাজ্জাদ|sakib সাকিব|salam সালাম|salim সেলিম|salma সালমা|salman সালমান|sam স্যাম',
    'samantha সামান্থা|samia সামিয়া|samir সমীর|samira সামিরা|samiul সামিউল|samuel স্যামুয়েল|sanjana সানজানা|sanjay সঞ্জয়|sanjida সানজিদা|sara সারা',
    'sarah সারা|sarkar সরকার|sarker সরকার|sarwar সারোয়ার|sathi সাথী|saurav সৌরভ|savannah সাভানা|sayed সাঈদ|sayeed সাঈদ|sayma সায়মা|scott স্কট|sean শন',
    'sebastian সেবাস্টিয়ান|selim সেলিম|selina সেলিনা|semontee সেমন্তী|sen সেন|seth সেথ|shabnam শবনম|shafiq শফিক|shafiqul শফিকুল|shahed শাহেদ|shahid শহীদ',
    'shahin শাহীন|shahriar শাহরিয়ার|shahriyar শাহরিয়ার|shaikh শেখ|shaila শায়লা|shajib সজীব|shakib সাকিব|shakil শাকিল|shamim শামীম|shamima শামীমা',
    'shamsul শামসুল|shandhi সন্ধি|shannon শ্যানন|shanta শান্তা|shanto শান্ত|shaon শাওন|sharif শরীফ|sharma শর্মা|sharmila শর্মিলা|sharmin শারমিন',
    'sharon শ্যারন|shathi সাথী|shawn শন|sheikh শেখ|shihab শিহাব|shila শীলা|shimul শিমুল|shipra শিপ্রা|shirin শিরিন|shoaib শোয়েব|shohag সোহাগ|shopno স্বপ্ন',
    'shoptorshi সপ্তর্ষি|shormi শর্মী|shorna স্বর্ণা|shourov সৌরভ|shrabon শ্রাবণ|shreya শ্রেয়া|shreyoshi শ্রেয়সী|shuvashish শুভাশিষ|shuvo শুভ|shuvro শুভ্র',
    'siddiq সিদ্দিক|siddique সিদ্দিকী|siddiqui সিদ্দিকী|sierra সিয়েরা|sifat সিফাত|sikder সিকদার|simon সাইমন|singh সিং|smith স্মিথ|sneha স্নেহা',
    'snigdha স্নিগ্ধা|sofia সোফিয়া|sohag সোহাগ|sohel সোহেল|soma সোমা|sophia সোফিয়া|sophie সোফি|sourav সৌরভ|sourov সৌরভ|spencer স্পেন্সার|srabon শ্রাবণ',
    'srabonti শ্রাবন্তী|stacy স্টেসি|stephanie স্টেফানি|stephen স্টিফেন|steve স্টিভ|steven স্টিভেন|stuart স্টুয়ার্ট|subrata সুব্রত|sudip সুদীপ',
    'sudipta সুদীপ্ত|sue সু|sultan সুলতান|sultana সুলতানা|sumaiya সুমাইয়া|suman সুমন|sumi সুমি|summer সামার|sumon সুমন|sumona সুমনা|supti সুপ্তি',
    'surja সূর্য|surjo সূর্য|susan সুজান|sushmita সুস্মিতা|susmita সুস্মিতা|swapna স্বপ্না|swapnil স্বপ্নিল|swarna স্বর্ণা|sydney সিডনি|syed সৈয়দ',
    'syfullah সাইফুল্লাহ|tabassum তাবাসসুম|tahmid তাহমিদ|tahmina তাহমিনা|tahsan তাহসান|tahsin তাহসিন|talukder তালুকদার|tamanna তামান্না|tamim তামিম',
    'tanha তানহা|tania তানিয়া|tanisha তানিশা|tanjila তানজিলা|tanjim তানজিম|tanveer তানভীর|tanvir তানভীর|tanzid তানজিদ|tanzila তানজিলা|tanzim তানজিম',
    'tapan তপন|tapas তাপস|tara তারা|tarek তারেক|tareq তারেক|tariq তারিক|tasfia তাসফিয়া|taskin তাসকিন|taslima তাসলিমা|tasneem তাসনিম|tasnia তাসনিয়া',
    'tasnim তাসনিম|tasnuva তাসনুভা|tauhid তৌহিদ|tawhid তাওহীদ|tawsif তাওসিফ|taylor টেইলর|ted টেড|teresa টেরেসা|thao থাও|theo থিও|theresa টেরেসা|thomas টমাস',
    'tiffany টিফানি|tim টিম|tisha তিশা|tithi তিথি|todd টড|tom টম|toma তমা|tonmoy তন্ময়|tony টনি|touhid তৌহিদ|towhid তাওহীদ|tracy ট্রেসি|tran ট্রান',
    'travis ট্র্যাভিস|trevor ট্রেভর|trina তৃণা|trisha তৃষা|tristan ট্রিস্টান|troy ট্রয়|tuhin তুহিন|tuli তুলি|tushar তুষার|tyler টাইলার|uddin উদ্দিন',
    'umar উমর|upoma উপমা|ur উর|urmi ঊর্মি|uttam উত্তম|vanessa ভ্যানেসা|vang ভ্যাং|victoria ভিক্টোরিয়া|vikram বিক্রম|vincent ভিনসেন্ট|violet ভায়োলেট',
    'wade ওয়েড|wahid ওয়াহিদ|walter ওয়াল্টার|wang ওয়াং|wasif ওয়াসিফ|wayne ওয়েইন|wei ওয়েই|wendy ওয়েন্ডি|wes ওয়েস|will উইল|william উইলিয়াম|wu উ',
    'wyatt ওয়াইয়াট|xavier জেভিয়ার|xiong শিয়ং|yang ইয়াং|yara ইয়ারা|yasin ইয়াসিন|yasir ইয়াসির|yasmin ইয়াসমিন|yeasin ইয়াসিন|yuki ইউকি|yusuf ইউসুফ',
    'zach জ্যাক|zahid জাহিদ|zahir জহির|zaman জামান|zannat জান্নাত|zara জারা|zarin জারিন|zerin জেরিন|zhang ঝাং|zhao ঝাও|zia জিয়া|zinnia জিনিয়া|zoe জোয়ি',
    'zubaer জুবায়ের|zubair জুবায়ের'
  ].join('|').split('|').forEach(function (e) { var i = e.indexOf(' '); KNOWN[e.slice(0, i)] = e.slice(i + 1); });
  var CON = [['sch', 'শ'], ['dt', 'ট'], ['chh', 'ছ'], ['ksh', 'ক্ষ'], ['kh', 'খ'], ['gh', 'ঘ'], ['ch', 'চ'], ['jh', 'ঝ'], ['th', 'থ'], ['dh', 'ধ'], ['ph', 'ফ'], ['bh', 'ভ'], ['sh', 'শ'], ['ck', 'ক'], ['ng', 'ং'], ['qu', 'কু'], ['b', 'ব'], ['c', 'ক'], ['d', 'দ'], ['f', 'ফ'], ['g', 'গ'], ['h', 'হ'], ['j', 'জ'], ['k', 'ক'], ['l', 'ল'], ['m', 'ম'], ['n', 'ন'], ['p', 'প'], ['q', 'ক'], ['r', 'র'], ['s', 'স'], ['t', 'ত'], ['v', 'ভ'], ['x', 'ক্স'], ['z', 'জ']];
  // [latin, standing alone, after a consonant]
  var VOW = [['aa', 'আ', 'া'], ['ai', 'আই', 'াই'], ['ay', 'এ', 'ে'], ['au', 'আউ', 'াউ'], ['ee', 'ই', 'ি'], ['ea', 'ই', 'ি'], ['ei', 'এই', 'েই'], ['ey', 'ই', 'ি'], ['ie', 'ই', 'ি'], ['oo', 'উ', 'ু'], ['ou', 'উ', 'ু'], ['oy', 'অয়', 'য়'], ['oi', 'ঐ', 'ৈ'], ['a', 'আ', 'া'], ['e', 'এ', 'ে'], ['i', 'ই', 'ি'], ['o', 'ও', 'ো'], ['u', 'উ', 'ু'], ['y', 'ই', 'ি']];
  var JOIN = /^(?:(?:[bcdfgkpt]|bh|dh|gh|sh)[rl]|s[tpkvlmn]|n(?:[dt]|dh|th)|m[pb]|nk|kt|pt|shw|bb|jj|kk)$/;

  Object.assign(KNOWN, { mohamed: 'মোহামেদ', mohamud: 'মোহামুদ', mohammad: 'মোহাম্মদ', mohammed: 'মোহাম্মদ', joyeeta: 'জয়িতা', joyita: 'জয়িতা', joy: 'জয়', schmidt: 'শ্মিট', schultz: 'শুল্টজ', kaitlin: 'কেইটলিন', caitlin: 'কেইটলিন', jyoti: 'জ্যোতি', jyotsna: 'জ্যোৎস্না', shyam: 'শ্যাম', shyamal: 'শ্যামল', vidya: 'বিদ্যা', bidya: 'বিদ্যা', ananya: 'অনন্যা', kanya: 'কন্যা', syeda: 'সৈয়দা', everett: 'এভারেট', sayeda: 'সৈয়দা', syed: 'সৈয়দ', sayed: 'সৈয়দ', siddiqua: 'সিদ্দিকা', siddika: 'সিদ্দিকা', siddique: 'সিদ্দিক', siddiqui: 'সিদ্দিকী', ayaan: 'আয়ান', montgomery: 'মন্টগোমারি', xiaoyu: 'শিয়াওইউ', xin: 'শিন', xi: 'শি', xu: 'শু', xiao: 'শিয়াও', xiong: 'শিওং', qi: 'ছি', qing: 'ছিং', qian: 'ছিয়ান', zhang: 'ঝাং', zhao: 'ঝাও', zhou: 'ঝোউ', zhu: 'ঝু', sven: 'স্ভেন', hiroshi: 'হিরোশি', faija: 'ফাইজা', farjana: 'ফারজানা', prodhan: 'প্রধান', syfullah: 'সাইফুল্লাহ', saifullah: 'সাইফুল্লাহ', sahriar: 'শাহরিয়ার', shahriar: 'শাহরিয়ার', miah: 'মিয়া', mia: 'মিয়া', md: 'মোঃ', mst: 'মোছাঃ', mehedi: 'মেহেদী', hasan: 'হাসান', protity: 'প্রতীতি', saha: 'সাহা', ashesh: 'অশেষ', ghosh: 'ঘোষ', haque: 'হক', hoque: 'হক', farhana: 'ফারহানা', abdullah: 'আব্দুল্লাহ', fahim: 'ফাহিম' });

  function find(list, s, i) {
    for (var k = 0; k < list.length; k++) if (s.substr(i, list[k][0].length) === list[k][0]) return list[k];
    return null;
  }
  function word(w) {
    var low = w.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (KNOWN[low]) return KNOWN[low];
    if (/[\u0980-\u09ff]/.test(w)) return w;
    var s = low.replace(/[^a-z]/g, '').replace(/([cdf-hl-np-tv-z])\1/g, '$1').replace(/([^aeiou])e$/, '$1');
    var out = '', i = 0, after = false, prev = '';
    while (i < s.length) {
      var glide = /^[aeo]y[aeiou]/.test(s.slice(i)); // Maya, Sayem, Keya: the y belongs to the next vowel
      var v = glide ? find([['a', 'আ', 'া'], ['e', 'এ', 'ে'], ['o', 'ও', 'ো']], s, i) : find(VOW, s, i), c = v ? null : find(CON, s, i);
      if (c && i === 0 && s[0] === 'x') c = ['x', 'শ']; if (c && i === 0 && /^q[^u]/.test(s) && s[1] === 'i') c = ['q', 'ছ'];
      if (c && c[0] === 't' && /^t(on|e?r|y)?$/.test(s.slice(i)) && /(ton|[nlrs]ter|[^aeiou]t|ett|itt)$/.test(s)) c = ['t', 'ট']; // Clinton, Hunter, Scott
      if (s[i] === 'y' && /[aeiou]/.test(s[i + 1] || '')) { out += i ? 'য়' : 'ইয়'; after = true; prev = ''; i++; continue; }
      if (s[i] === 'w' && s[i + 1] === 'i') { out += 'উ'; after = false; prev = ''; i++; continue; }
      if (i === 0 && s.substr(0, 2) === 'ng') { i++; continue; }
      if (s[i] === 'w' && prev === 'sh') { out += '্ব'; i++; continue; }
      if (s[i] === 'w') { out += 'ও'; if (/[aeiou]/.test(s[i + 1] || '')) { out += 'য়'; after = true; } else after = false; prev = ''; i++; continue; }
      if (v) {
        // a short o inside a name is the vowel Bangla consonants already carry
        if (after && v[0] === 'o' && i > 0 && i + 1 < s.length) out += '';
        else if (after) out += v[2];
        else out += (i && v[0] === 'a') ? 'য়া' : v[1];
        after = false; prev = ''; i += v[0].length;
      } else if (c) {
        if (prev === 'n' && c[0] === 'k') out = out.slice(0, -1) + 'ঙ';
        if (after && JOIN.test(prev + c[0])) out += '্';
        out += c[1]; prev = c[0]; after = c[1] !== 'ং' && c[1] !== 'কু'; i += c[0].length;
      } else i++;
    }
    return out;
  }
  window.toBangla = function (name) {
    return name.trim().split(/\s+/).filter(Boolean).map(word).filter(Boolean).join(' ');
  };
})();
