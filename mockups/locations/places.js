/*
English province labels and approximate marker positions derived from apisit/thailand.json.
Copyright (c) 2012 Apisit Toompakdee.

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
*/
const countries = [
 [
  "united-kingdom",
  "สหราชอาณาจักร",
  "United Kingdom",
  -0.125,
  51.5,
  "Big Ben"
 ],
 [
  "france",
  "ฝรั่งเศส",
  "France",
  2.294,
  48.858,
  "Eiffel Tower"
 ],
 [
  "japan",
  "ญี่ปุ่น",
  "Japan",
  138.727,
  35.361,
  "Mount Fuji"
 ],
 [
  "finland",
  "ฟินแลนด์",
  "Finland",
  25.846,
  66.543,
  "Santa Claus Village"
 ],
 [
  "italy",
  "อิตาลี",
  "Italy",
  12.492,
  41.89,
  "Colosseum"
 ],
 [
  "united-states",
  "สหรัฐอเมริกา",
  "United States",
  -74.045,
  40.689,
  "Statue of Liberty"
 ],
 [
  "australia",
  "ออสเตรเลีย",
  "Australia",
  151.215,
  -33.857,
  "Sydney Opera House"
 ],
 [
  "singapore",
  "สิงคโปร์",
  "Singapore",
  103.854,
  1.286,
  "Merlion"
 ]
];

const provinces = [
  ["mae-hong-son", "แม่ฮ่องสอน", "Mae Hong Son", 98.108, 18.727, ""],
  ["chumphon", "ชุมพร", "Chumphon", 99.018, 10.335, ""],
  ["nakhon-si-thammarat", "นครศรีธรรมราช", "Nakhon Si Thammarat", 99.66, 8.478, ""],
  ["phuket", "ภูเก็ต", "Phuket", 98.341, 7.986, ""],
  ["phangnga", "พังงา", "Phangnga", 98.471, 8.768, ""],
  ["ranong", "ระนอง", "Ranong", 98.735, 9.977, ""],
  ["surat-thani", "สุราษฎร์ธานี", "Surat Thani", 99.06, 8.998, ""],
  ["krabi", "กระบี่", "Krabi", 98.992, 8.214, ""],
  ["phatthalung", "พัทลุง", "Phatthalung", 100.025, 7.516, ""],
  ["satun", "สตูล", "Satun", 99.987, 6.868, ""],
  ["songkhla", "สงขลา", "Songkhla", 100.509, 6.837, ""],
  ["trang", "ตรัง", "Trang", 99.637, 7.551, ""],
  ["yala", "ยะลา", "Yala", 101.246, 6.294, ""],
  ["chiang-rai", "เชียงราย", "Chiang Rai", 99.724, 19.717, ""],
  ["chiang-mai", "เชียงใหม่", "Chiang Mai", 98.764, 18.706, ""],
  ["lampang", "ลำปาง", "Lampang", 99.463, 18.25, ""],
  ["lamphun", "ลำพูน", "Lamphun", 99.014, 18.088, ""],
  ["nan", "น่าน", "Nan", 100.668, 18.779, ""],
  ["phayao", "พะเยา", "Phayao", 100.226, 19.254, ""],
  ["phrae", "แพร่", "Phrae", 100.043, 18.206, ""],
  ["phitsanulok", "พิษณุโลก", "Phitsanulok", 100.549, 17.013, ""],
  ["sukhothai", "สุโขทัย", "Sukhothai", 99.708, 17.296, ""],
  ["uttaradit", "อุตรดิตถ์", "Uttaradit", 100.437, 17.742, ""],
  ["kanchanaburi", "กาญจนบุรี", "Kanchanaburi", 99.171, 14.648, ""],
  ["kamphaeng-phet", "กำแพงเพชร", "Kamphaeng Phet", 99.401, 16.287, ""],
  ["phichit", "พิจิตร", "Phichit", 100.371, 16.178, ""],
  ["phetchabun", "เพชรบูรณ์", "Phetchabun", 101.233, 16.404, ""],
  ["suphan-buri", "สุพรรณบุรี", "Suphan Buri", 99.783, 14.71, ""],
  ["tak", "ตาก", "Tak", 98.786, 16.816, ""],
  ["uthai-thani", "อุทัยธานี", "Uthai Thani", 99.519, 15.336, ""],
  ["ang-thong", "อ่างทอง", "Ang Thong", 100.341, 14.619, ""],
  ["chai-nat", "ชัยนาท", "Chai Nat", 100.014, 15.168, ""],
  ["lop-buri", "ลพบุรี", "Lop Buri", 100.945, 14.978, ""],
  ["nakhon-nayok", "นครนายก", "Nakhon Nayok", 101.239, 14.279, ""],
  ["prachin-buri", "ปราจีนบุรี", "Prachin Buri", 101.595, 14.12, ""],
  ["nakhon-sawan", "นครสวรรค์", "Nakhon Sawan", 99.999, 15.748, ""],
  ["phra-nakhon-si-ayutthaya", "พระนครศรีอยุธยา", "Phra Nakhon Si Ayutthaya", 100.549, 14.422, ""],
  ["pathum-thani", "ปทุมธานี", "Pathum Thani", 100.58, 14.071, ""],
  ["sing-buri", "สิงห์บุรี", "Sing Buri", 100.342, 14.935, ""],
  ["saraburi", "สระบุรี", "Saraburi", 100.925, 14.564, ""],
  ["bangkok", "กรุงเทพมหานคร", "Bangkok", 100.489, 13.744, "วัดอรุณราชวราราม"],
  ["nonthaburi", "นนทบุรี", "Nonthaburi", 100.359, 13.976, ""],
  ["nakhon-pathom", "นครปฐม", "Nakhon Pathom", 100.102, 13.883, ""],
  ["phetchaburi", "เพชรบุรี", "Phetchaburi", 99.574, 13.019, ""],
  ["prachuap-khiri-khan", "ประจวบคีรีขันธ์", "Prachuap Khiri Khan", 99.562, 11.783, ""],
  ["ratchaburi", "ราชบุรี", "Ratchaburi", 99.635, 13.535, ""],
  ["samut-prakan", "สมุทรปราการ", "Samut Prakan", 100.714, 13.617, ""],
  ["samut-sakhon", "สมุทรสาคร", "Samut Sakhon", 100.245, 13.601, ""],
  ["samut-songkhram", "สมุทรสงคราม", "Samut Songkhram", 99.939, 13.371, ""],
  ["si-sa-ket", "ศรีสะเกษ", "Si Sa Ket", 104.412, 14.936, ""],
  ["ubon-ratchathani", "อุบลราชธานี", "Ubon Ratchathani", 104.946, 15.154, ""],
  ["amnat-charoen", "อำนาจเจริญ", "Amnat Charoen", 104.704, 15.828, ""],
  ["yasothon", "ยโสธร", "Yasothon", 104.368, 15.878, ""],
  ["chon-buri", "ชลบุรี", "Chon Buri", 101.175, 13.14, ""],
  ["chachoengsao", "ฉะเชิงเทรา", "Chachoengsao", 101.399, 13.582, ""],
  ["chanthaburi", "จันทบุรี", "Chanthaburi", 102.119, 12.8, ""],
  ["sa-kaeo", "สระแก้ว", "Sa Kaeo", 102.295, 13.816, ""],
  ["rayong", "ระยอง", "Rayong", 101.425, 12.923, ""],
  ["trat", "ตราด", "Trat", 102.506, 12.363, ""],
  ["buri-ram", "บุรีรัมย์", "Buri Ram", 102.981, 15.047, ""],
  ["chaiyaphum", "ชัยภูมิ", "Chaiyaphum", 101.824, 16.149, ""],
  ["khon-kaen", "ขอนแก่น", "Khon Kaen", 102.569, 16.457, ""],
  ["kalasin", "กาฬสินธุ์", "Kalasin", 103.593, 16.657, ""],
  ["maha-sarakham", "มหาสารคาม", "Maha Sarakham", 103.175, 16.039, ""],
  ["nakhon-ratchasima", "นครราชสีมา", "Nakhon Ratchasima", 102.189, 14.872, ""],
  ["roi-et", "ร้อยเอ็ด", "Roi Et", 103.856, 15.986, ""],
  ["surin", "สุรินทร์", "Surin", 103.63, 15.015, ""],
  ["loei", "เลย", "Loei", 101.579, 17.324, ""],
  ["nong-khai", "หนองคาย", "Nong Khai", 102.78, 17.903, ""],
  ["sakon-nakhon", "สกลนคร", "Sakon Nakhon", 103.778, 17.524, ""],
  ["udon-thani", "อุดรธานี", "Udon Thani", 102.887, 17.511, ""],
  ["nong-bua-lam-phu", "หนองบัวลำภู", "Nong Bua Lam Phu", 102.25, 17.126, ""],
  ["nakhon-phanom", "นครพนม", "Nakhon Phanom", 104.284, 17.427, ""],
  ["mukdahan", "มุกดาหาร", "Mukdahan", 104.497, 16.548, ""],
  ["narathiwat", "นราธิวาส", "Narathiwat", 101.625, 6.225, ""],
  ["pattani", "ปัตตานี", "Pattani", 101.409, 6.659, ""],
  ["bueng-kan", "บึงกาฬ", "Bueng Kan", 103.788, 17.993, ""]
];
