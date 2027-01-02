// All the words on the site live here, so they are easy to edit.

// cues: the second at which each sentence starts in audio/tour-NN.mp3 (len = length of the clip). If a text or its recording changes, update them.
export const TOUR = [
  {
    title: 'Welcome to the garden',
    text: 'You are standing just inside the great gateway of a Mughal garden. Look straight ahead. One long line of water runs all the way to the tomb at the far end, and everything in the garden is arranged around it. The Mughal emperors ruled much of South Asia from the early 1500s to the 1700s, and gardens like this were among their proudest creations.',
    cues: [0, 4.06, 5.51, 12.6], len: 23.7,
    pos: [0, 2.0, 55], look: [0, 9, -75],
  },
  {
    title: 'A picture of paradise',
    text: 'From above, you can see the plan. Two water channels cross in the middle and divide the garden into four equal parts. This is called a char bagh, which means four gardens. The four channels stand for the four rivers of paradise described in the Quran: rivers of water, milk, wine and honey.',
    cues: [0, 2.36, 7.24, 11.12], len: 19.2,
    pos: [75, 90, 80], look: [0, 0, -12], phone: { pos: [0, 250, 125], look: [0, 0, -5] },
  },
  {
    title: 'The walls',
    text: 'High walls of red sandstone surround the whole garden. Our word paradise comes from the old Persian word pairidaeza, which simply meant a walled enclosure. Outside lay dust, heat and noise. Inside, behind the walls, was a cool, green and ordered world.',
    cues: [0, 3.77, 9.76, 12.77], len: 17.5,
    pos: [-40, 2.2, 3.2], look: [-58.4, 4.5, -7],
  },
  {
    title: 'Raised walkways',
    text: 'The paths are built higher than the flower beds. Walking along them, visitors looked down over the flowers, as if over a carpet. In fact, Persian carpets were often woven with this very pattern of channels, paths and flower beds, so that a garden could be carried indoors.',
    cues: [0, 3.02, 8.21], len: 17.4,
    pos: [-28.5, 4.4, 26], look: [-25.2, -0.8, 13],
  },
  {
    title: 'Running water',
    text: 'Water is the heart of the garden. It was brought from a river or a deep well, often lifted by oxen turning a wheel, and then it flowed gently by gravity through these narrow stone channels. The sound and movement of water cooled the air in the hot Indian summer.',
    cues: [0, 2.58, 12.79], len: 17.4,
    pos: [2.6, 1.6, 32], look: [0, 2.2, -30],
  },
  {
    title: 'The central pool',
    text: 'Where the two channels meet is a square pool with fountains. The Mughals called a pool like this a hauz. It is the centre of the whole design. Sitting beside it, you could see the garden reflected in still water and hear the fountains splashing all around you.',
    cues: [0, 3.77, 6.5, 8.94], len: 15.9,
    pos: [-3.2, 1.9, 9.6], look: [-0.8, 2.6, -75],
  },
  {
    title: 'The four quadrants',
    text: 'Each of the four parts is divided again into four smaller beds, giving sixteen in all. The beds are sunken, so that flowers and fruit grow at about the height of a visitor\'s hand. A small fountain sits where the narrower paths cross.',
    cues: [0, 5.82, 11.66], len: 15.2,
    pos: [28.5, 3.4, 45], look: [28.5, -0.5, 27],
  },
  {
    title: 'Cypress and fruit trees',
    text: 'Tall, dark cypress trees line the main walkway. The cypress stays green all year, so it stood for eternity. Fruit trees, such as mango, orange and pomegranate, flower and fruit again every year, so they stood for life and renewal. Planting them together showed both ideas side by side.',
    cues: [0, 3.37, 7.17, 15.36], len: 19.2,
    pos: [19, 2.4, 4.5], look: [18.6, 4.6, -20], phone: { pos: [-19, 2.6, -4.5], look: [-17.5, 4.4, 20] },
  },
  {
    title: 'Flowers',
    text: 'The beds were planted with roses, tulips, narcissus, irises, carnations and sweet-smelling jasmine. The emperor Babur, who founded the Mughal dynasty, loved flowers. He wrote that in the hills near Kabul he once had thirty-two or thirty-three different kinds of tulip counted.',
    cues: [0, 7.85, 12.32], len: 18.6,
    pos: [-27.8, 0.8, 20], look: [-25.6, -0.1, 14],
  },
  {
    title: 'The tomb',
    text: 'At the end of the main axis, on a high terrace, stands a tomb of red sandstone and white marble. Great Mughal tombs, such as Humayun\'s Tomb in Delhi and the Taj Mahal in Agra, were built inside gardens like this one, so that the person buried there would rest in a garden of paradise.',
    cues: [0, 6.73], len: 18.6,
    light: 0.36, // 0 day, 0.4 sunset, 1 night
    pos: [0, 3.6, -18], look: [0, 13, -75], phone: { pos: [0, 3.2, -4], look: [0, 15, -75] },
  },
  {
    title: 'Babur, the first gardener',
    text: 'Babur came to India from Kabul in 1526. He complained in his memoirs that the plains of Hindustan had no running water and no gardens. So he started building them. One of the first, in Agra, is still known today as the Ram Bagh. Every Mughal emperor after him built gardens of his own.',
    cues: [0, 4.84, 10.45, 12.41, 17.09], len: 20.7,
    light: 0.5, // 0 day, 0.4 sunset, 1 night
    pos: [-58, 42, 55], look: [0, 4, -30],
  },
  {
    title: 'Gardens across the empire',
    text: 'You can still visit Mughal gardens today: the Shalimar Bagh and Nishat Bagh beside Dal Lake in Kashmir, the Shalimar Gardens in Lahore, Humayun\'s Tomb in Delhi and the Taj Mahal in Agra. Thank you for walking through this garden. You can now explore it on your own.',
    cues: [0, 12.87, 14.96], len: 17.1,
    light: 1, // 0 day, 0.4 sunset, 1 night
    pos: [0, 15, 50], look: [0, 25, -75], phone: { pos: [0, 13, 50], look: [0, 30, -75] },
  },
];

const ELEPHANT = 'Mughal emperors rode elephants in processions, in battle and on hunts. Akbar loved them, and his court historian Abu\'l-Fazl described how the emperor\'s own elephants were ranked, fed and dressed. The decorated cloth is called a jhool, and the seat on top is a howdah.';

const LIFT = 'Outside the west wall, two bullocks draw water up from a well with a rope, a roller and a big leather bucket. Every fountain and channel in the garden depends on them. Follow the water to see how it gets there.';
const CANOPY = 'For a visit to the garden, servants laid out carpets and put up a cloth awning, called a shamiana, to make a room in the open air. Akbar\'s court historian Abu\'l-Fazl described the awnings, tents and carpets kept in the royal stores. Tap the carpet to sit down and look over the garden.';

// "Watch it being built": what is told while the garden rises from bare ground (the timing is in making.js)
export const MAKING = [
  { title: 'First, the lines', text: 'A garden began as a drawing on bare earth. In a painting of Babur at work on his garden, made about 1590, two men stretch a string along the watercourse to keep it straight. Two lines cross in the middle, and the ground is in four parts.',
    yaw: 0.12, pitch: 1.02, dist: 186, target: [0, 0, -16] },
  { title: 'Then the water', text: 'Water decided everything else. When Babur made his garden at Agra, he had the great well dug first. The channels run out from the middle along the lines, and the paths are built up beside them, higher than the beds.',
    yaw: -0.28, pitch: 0.72, dist: 128, target: [0, 0, 2] },
  { title: 'Walls all around', text: 'High walls keep out dust, animals and the hot wind, and a great gateway lets you in. Our word paradise comes from an old Persian word for a place with a wall around it.',
    yaw: 0.5, pitch: 0.4, dist: 150, target: [0, 0, 2] },
  { title: 'The tomb rises', text: 'This was the slowest part. Humayun\'s Tomb in Delhi was begun in the 1560s and took several years to build. At Agra a French traveller, Tavernier, heard that scaffolding was built of brick, as wood was scarce. Scholars now think bamboo, as here, is likelier.',
    yaw: 0.34, pitch: 0.2, dist: 98, target: [0, 13, -72] },
  { title: 'Last, the planting', text: 'Cypresses line the paths, and fruit trees and flowers fill the beds. Babur wrote that he planted roses and narcissus in beds that matched each other. Then came the gardeners\' work, which never ends.',
    yaw: -0.35, pitch: 0.46, dist: 152, target: [0, 0, -12] },
];

// "Follow the water": the garden's waterworks, shown step by step
export const WATER = [
  {
    title: 'Drawn from the well',
    text: 'The plains have few streams, so water had to be lifted. Babur described how it was done around Agra. A rope runs from a big bucket, over a roller held by a wooden fork, to a bullock. One person drives the bullock and another empties the bucket.',
    pos: [-94, 11.5, 19], look: [-75, 4.4, 0], phone: { pos: [-94, 14.4, 18.6], look: [-77, 2.3, 2] },
  },
  {
    title: 'Across on arches',
    text: 'The bucket is tipped out high above the ground, into a channel carried on arches. Starting high is the secret: from here the water needs no pump, because its own weight pushes it all the way through the garden.',
    pos: [-88, 13, 20], look: [-71, 2.4, 2], phone: { pos: [-87, 15, 20], look: [-69, 2.6, 2.5] },
  },
  {
    title: 'Hidden under the paths',
    text: 'Inside the wall the water drops into pipes of baked clay, buried out of sight, and spreads to every fountain. Archaeologists found clay pipes, copper pipes and parts of old fountains at Humayun\'s Tomb in Delhi.',
    pos: [-78, 88, 82], look: [0, 0, -6], phone: { pos: [0, 205, 118], look: [0, 0, 0] },
  },
  {
    title: 'Every jet the same height', cut: 0.3, // the garden is sliced open here (z), so this view must look level, straight up the garden
    text: 'Here is the garden cut open. Under each fountain sits a copper pot, fed by the clay pipe below. This clever system is known from the Taj Mahal. The pots fill first. Only then do the jets rise, all together and to the same height.',
    pos: [18, 2.7, 11.6], look: [18, 2.7, 0], phone: { pos: [18, 2.5, 15], look: [18, 2.5, 0] },
    labels: [['Copper pot', 14.41, -1], ['Clay pipe', 18, -1.8]],
  },
  {
    title: 'And on to the trees',
    text: 'Nothing is wasted. The channels overflow into the beds, which lie lower than the paths, and soak the roots of the flowers and fruit trees. The same water that cooled the air and made the music now makes the garden grow.',
    pos: [-52, 62, 72], look: [0, 0, 4], phone: { pos: [0, 118, 92], look: [0, 0, 8] },
  },
];

// Places that have floating name tags in 3D and numbered dots on the plan.
export const PLACES = [
  {
    id: 'gate', name: 'The Gateway', at: [0, 16.5, 62], plan: [-17, 63],
    walk: [0, 74.6], look: [0, 6.5, 40],
    text: 'Visitors entered through a single great gateway of red sandstone. Its tall pointed arch is called an iwan. From the gateway you see the whole length of the garden at once, with the water leading your eye to the tomb.',
  },
  {
    id: 'pool', name: 'Central Pool', at: [0, 4.5, 0], plan: [0, 0],
    walk: [8.5, 8.5],
    text: 'The square pool, or hauz, sits where the two main channels cross. Fountains splash in the middle and at the corners. It is the centre point of the whole garden plan.',
  },
  {
    id: 'channel', name: 'Water Channel', at: [0, 2.2, 32], plan: [0, 40],
    walk: [2.6, 50],
    text: 'Narrow channels lined with stone carry water through the garden. The water moves slowly by gravity. Small fountains along the way add sound and keep the air cool.',
  },
  {
    id: 'tomb', name: 'The Tomb', at: [0, 34, -75], plan: [-17, -78],
    walk: [0, -24],
    text: 'The tomb stands on a high terrace at the end of the main axis. It is built of red sandstone with white marble outlines, and topped by a white marble dome and four small domed pavilions called chhatris.',
  },
  {
    id: 'terrace', name: 'Terrace Steps', at: [0, 6.5, -56], plan: [0, -55],
    walk: [0, -36],
    text: 'A wide flight of steps leads up to the terrace. The terrace is decorated with rows of arched niches, outlined in white marble.',
  },
  {
    id: 'beds', name: 'Sunken Flower Beds', at: [-24.6, 1.5, 12.5], plan: [-21, 11],
    walk: [-27.8, 20], look: [-25.4, 0.5, 13],
    text: 'Each of the four quadrants is split into four sunken beds. Flowers grow along the edges, close to the eye of anyone walking past on the raised paths, and fruit trees fill the middle.',
  },
  {
    id: 'qfountain', name: 'Quadrant Fountain', at: [28.5, 2.4, 28.5], plan: [28.5, 28.5],
    walk: [28.5, 33],
    text: 'Where the smaller paths cross in each quadrant, a little pool with a fountain repeats the pattern of the big central pool, on a smaller scale.',
  },
  {
    id: 'cypress', name: 'Cypress Avenue', at: [-6.8, 10.5, 24], plan: [-6.8, 18],
    walk: [-3.2, 50],
    text: 'Cypress trees line the main walkway. Evergreen and tall, the cypress stood for eternity, while the fruit trees beside them stood for life and renewal.',
  },
  {
    id: 'wall', name: 'Garden Walls', at: [-59, 9.5, -20], plan: [-59, -20],
    walk: [-54, 4],
    text: 'Sandstone walls with a row of blind arches on the inside enclose the whole garden. The row of pointed stones along the top is called a kangura. Towers with domed pavilions stand at the four corners.',
  },
  {
    id: 'view', name: 'View from the Terrace', at: [-19, 7.5, -61], plan: [-19, -64],
    walk: [0, -60], look: [0, 7.2, 20],
    text: 'Stand at the top of the steps and look back. From here the plan of the garden is clear: one straight line of water, the pool at the crossing, and the gateway at the far end.',
  },
  {
    id: 'canopy', name: 'The Royal Canopy', at: [21, 9.6, -66.6], plan: [24, -61],
    walk: [8.4, -60.2], look: [21, 9.4, -66.6],
    text: CANOPY,
  },
  {
    id: 'lift', name: 'The Water Lift', at: [-77, 11.5, 2], plan: [-53, 0], water: true,
    walk: [-55, 3], look: [-59, 6, 4.6],
    text: LIFT,
  },
  {
    id: 'elephant', name: 'Royal Elephants', at: [-6.1, 6.9, 71.4], plan: [17, 63],
    walk: [2.6, 74.6], look: [-6.1, 6.2, 71.4],
    text: ELEPHANT,
  },
];

// the real gardens, in the order they were made; "at" is longitude and latitude
export const GARDENS = [
  { name: 'Bagh-e Babur', city: 'Kabul', when: 'Early 1500s', at: [69.17, 34.53], text: 'A garden that climbs a hillside above Kabul in terraces. Babur, the first Mughal emperor, is buried here. He died in Agra in 1530, and his body was brought here in the 1540s.' },
  { name: 'Ram Bagh', city: 'Agra', when: '1520s', at: [78.03, 27.18], text: 'Often called the oldest Mughal garden in India. Babur is said to have laid it out beside the Yamuna River soon after he took Agra.' },
  { name: 'Humayun\'s Tomb', city: 'Delhi', when: '1560s', at: [77.22, 28.61], text: 'The first of the great Mughal garden tombs, built for the second emperor while his son Akbar ruled. It stands in the middle of a four-part garden. Its red sandstone and white marble inspired the tomb in this garden.' },
  { name: 'Shalimar Bagh', city: 'Srinagar', when: 'About 1620', at: [74.87, 34.12], text: 'Made for Emperor Jahangir near Dal Lake in Kashmir, while his son, the future Shah Jahan, oversaw the work. Around 1630 a second garden was added above it, with a pavilion of black marble.' },
  { name: 'Nishat Bagh', city: 'Srinagar', when: '1630s', at: [74.87, 34.12], text: 'Twelve terraces step down the hillside to Dal Lake, with water running through the middle. It was made by Asaf Khan, the brother of Empress Nur Jahan.' },
  { name: 'Taj Mahal', city: 'Agra', when: 'Begun about 1632', at: [78.03, 27.18], text: 'The tomb that Shah Jahan built for his wife, Mumtaz Mahal. It stands above the Yamuna River, at the far end of its four-part garden, like the tomb in this one.' },
  { name: 'Shalimar Gardens', city: 'Lahore', when: '1641 to 1642', at: [74.35, 31.56], text: 'Laid out for Shah Jahan on three terraces, each lower than the one before, with more than 400 fountains.' },
];

export const FLORA = [
  {
    id: 'rose', name: 'Rose', local: 'gul',
    text: 'The favourite flower of Persian poetry. Rose water was used in food, medicine and perfume. According to the emperor Jahangir\'s memoirs, his wife Nur Jahan\'s mother discovered a way to make attar, a rich perfumed oil, from roses.',
  },
  {
    id: 'tulip', name: 'Tulip', local: 'lala',
    text: 'Wild tulips grow in the hills of Afghanistan and Central Asia, where the Mughals came from. Babur wrote that near Kabul he once had 32 or 33 different kinds of tulip counted.',
  },
  {
    id: 'narcissus', name: 'Narcissus', local: 'nargis',
    text: 'A small, sweet-smelling spring flower. In Persian poetry the narcissus stands for an eye, because its pale petals and dark centre seem to be looking at you.',
  },
  {
    id: 'iris', name: 'Iris', local: 'susan',
    text: 'Irises appear again and again in Mughal paintings and in the stone inlay of Mughal tombs. In Kashmir they are still planted in large numbers.',
  },
  {
    id: 'jasmine', name: 'Jasmine', local: 'chameli',
    text: 'White jasmine opens and smells strongest in the evening. Mughal gardens were enjoyed after dark too. One in Agra, the Mehtab Bagh, was made for moonlit nights, and that is what its name means: the moonlight garden.',
  },
  {
    id: 'lotus', name: 'Sacred Lotus', local: 'kamal',
    text: 'The lotus grows from the mud at the bottom of a pond and lifts its flowers clear of the water. The emperor Jahangir wrote of bees that were shut inside when a lotus closed, and stayed there all night until it opened again. Turn the switch to night and watch these close.',
  },
  {
    id: 'cypress', name: 'Cypress', local: 'sarv',
    text: 'Tall, slender and always green, the cypress stood for eternity. It was planted in long avenues beside the walkways and channels.',
  },
  {
    id: 'chinar', name: 'Chinar (Plane tree)', local: 'chinar',
    text: 'A huge shady tree with leaves that turn red and gold in autumn. The Mughals planted many chinars in Kashmir; Nasim Bagh in Srinagar, a garden begun by Akbar, still has hundreds of them.',
  },
  {
    id: 'mango', name: 'Mango', local: 'aam',
    text: 'Babur did not like much about India at first, but he praised the mango and called it the best fruit of Hindustan. Mango groves were planted in many Mughal gardens.',
  },
  {
    id: 'pomegranate', name: 'Pomegranate', local: 'anar',
    text: 'The pomegranate is one of the fruits of paradise named in the Quran. With its red flowers and red fruit, it was a favourite garden tree.',
  },
  {
    id: 'orange', name: 'Orange', local: 'narang',
    text: 'Babur planted orange and pomegranate trees in his Garden of Fidelity, the Bagh-i Wafa, near Jalalabad, and wrote how beautiful the garden looked when the oranges took on their colour.',
  },
];

// What a tap on anything in the garden says. Plants reuse the FLORA texts;
// places reuse PLACES; the rest are here.
const EXTRA = {
  peacock: { name: 'Peacock', kind: 'Bird', local: 'mor', text: 'Peacocks are native to India, and Mughal artists loved to paint them. The emperor Shah Jahan\'s most famous seat was called the Peacock Throne, after the jewelled peacocks on it. A male raises his long feathers and shivers them to show off, so stay a moment and watch.' },
  fish: { name: 'Palace Fish', kind: 'In the pool', local: 'machhli', text: 'At a spring in a royal garden in Kashmir, the fish are said to have worn gold rings, a gift from the empress Nur Jahan. The French traveller François Bernier recorded the story in the 1660s. Look for the rings on the largest fish here, and touch the water to feed them.' },
  carpet: { name: 'The Carpet', kind: 'Under the canopy', local: 'qalin', text: 'Abu\'l-Fazl wrote in the 1590s that carpet weavers were at work in every town, and most of all in Agra, Fatehpur and Lahore. Mughal carpets were covered in flowers, so even indoors you could sit in a garden. Carved stone weights hold the corners down when the wind blows.' },
  fruit: { name: 'A Tray of Fruit', kind: 'Under the canopy', text: 'Melon, pomegranates, oranges and grapes. The first Mughal emperor, Babur, missed the melons and grapes of his old home in Kabul. In a letter to a friend he wrote that he had cut open a melon and eaten it, and that it left him in tears.' },
  ewer: { name: 'Ewer and Cups', kind: 'Under the canopy', text: 'Long-necked ewers and small cups stand beside emperors in many Mughal paintings. The most famous cup that survives was made for Shah Jahan in 1657. It is carved from white jade in the shape of a gourd, with a handle that ends in the head of a goat or ram.' },
  book: { name: 'An Illustrated Book', kind: 'Under the canopy', local: 'kitab', text: 'Mughal emperors kept great libraries and workshops of painters. Akbar had the memoirs of his grandfather Babur translated into Persian and filled with pictures. One of them shows Babur himself giving orders as his garden is laid out in four parts by channels of water.' },
  elephant: { name: 'Royal Elephant', kind: 'Animal', local: 'hathi', text: ELEPHANT },
  cenotaph: { name: 'The Cenotaph', kind: 'Inside the tomb', text: 'This marble block, called a cenotaph, marks the grave, but the body is not here. In great Mughal tombs such as Humayun\'s Tomb and the Taj Mahal, the real grave lies in a quiet chamber underneath, and the cenotaph in the hall above is the one visitors see. The flowers are coloured stone set into the marble, as in several Mughal tombs of the 1600s.' },
  'tomb-inside': { name: 'The Tomb Hall', kind: 'Inside the tomb', text: 'The central hall is lined with white marble and rises high under the dome. Light comes in through the four great doorways and through stone screens called jali, carved with patterns of tiny holes, so the room stays cool and softly lit. In 1611 an English merchant, William Finch, saw rich carpets in Humayun\'s Tomb.' },
  dome: { name: 'The Marble Dome', kind: 'Building', text: 'A great onion-shaped dome of white marble crowns the tomb. It sits on a round base called a drum, and is topped by a gilded finial. Domes like this can be seen on Humayun\'s Tomb and the Taj Mahal.' },
  chhatri: { name: 'Chhatri', kind: 'Building', text: 'A chhatri is a small domed pavilion held up on slender pillars. The word means umbrella. Chhatris stand on the corners of the roof and make the outline of the building more graceful against the sky.' },
  'chhatri-gate': { name: 'Chhatri', kind: 'Building', text: 'A chhatri is a small domed pavilion held up on slender pillars. The word means umbrella. These ones crown the gateway, so it can be seen from far away.' },
  tower: { name: 'Corner Tower', kind: 'Building', text: 'A many-sided tower stands at each corner of the garden wall, topped with a domed chhatri. The towers mark the edges of the garden and can be seen from far across the fields.' },
  steps: { name: 'Terrace Steps', kind: 'Building', text: 'A wide flight of steps rises from the garden to the terrace where the tomb stands. Climbing them, visitors moved from the garden of the living towards the resting place of the dead.' },
  'terrace-top': { name: 'The Terrace', kind: 'Building', text: 'The tomb stands on a broad raised platform called a plinth. Raising it up made the tomb look grander, and gave a view back over the whole garden.' },
  terrace: { name: 'The Terrace', kind: 'Building', text: 'The front of the terrace is lined with rows of arched niches, each outlined in white marble. The same arch shape repeats everywhere in the garden, from the walls to the tomb itself.' },
  fountain: { name: 'Lotus Fountain', kind: 'Water', text: 'In the centre of the pool, a fountain rises from a stone platform carved like a lotus flower. Mughal engineers used the height of a water tank to push water up through pipes, with no pumps at all.' },
  lawn: { name: 'Sunken Bed', kind: 'Garden', text: 'The beds are set lower than the paths, so that the tops of the flowers and fruit trees are close to the eye of someone walking past. The ground was watered by little channels opened from the main water courses.' },
  shrub: { name: 'Border Shrubs', kind: 'Plant', text: 'Low shrubs and herbs fill the edges of the beds behind the flowers, giving them a green background. Scent mattered too: Abu\'l-Fazl wrote that sweet-smelling flowers were used in large quantities at Akbar\'s court.' },
  'village-tree': { name: 'Trees of the Countryside', kind: 'Plant', text: 'Outside the walls grow the trees of the countryside: shady neem, peepal and banyan trees around wells and villages. Compare their loose shapes with the neat rows inside the garden.' },
  countryside: { name: 'The Countryside', kind: 'Landscape', text: 'Beyond the walls lie farm fields of wheat, millet and mustard. The garden was a world apart from the hot, dusty plains around it.' },
  road: { name: 'The Approach', kind: 'Landscape', text: 'A road leads across the fields to the great gateway. Visitors would arrive along it and see only the walls and the gate, with no hint of the green paradise hidden inside.' },
};
const kindOf = { rose: 'Flower', tulip: 'Flower', narcissus: 'Flower', iris: 'Flower', jasmine: 'Flower', lotus: 'Water plant', cypress: 'Tree', chinar: 'Tree', mango: 'Fruit tree', pomegranate: 'Fruit tree', orange: 'Fruit tree' };
const placeKind = { gate: 'Building', pool: 'Water', channel: 'Water', tomb: 'Building', terrace: 'Building', canopy: 'On the terrace', lift: 'Outside the walls', beds: 'Garden', qfountain: 'Water', cypress: 'Tree', wall: 'Building' };

export function describe(id) {
  if (EXTRA[id]) return { id, ...EXTRA[id] };
  const f = FLORA.find(x => x.id === id);
  if (f) return { id, name: f.name, kind: kindOf[id] || 'Plant', text: f.text, local: f.local, plant: true };
  const p = PLACES.find(x => x.id === id);
  if (p) return { id, name: p.name, kind: placeKind[id] || 'Garden', text: p.text, place: p };
  return null;
}
