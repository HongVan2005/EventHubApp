export const categories = [
  { id: "sports", label: "Sports", icon: "football-outline", color: "#FF7A7A" },
  { id: "music", label: "Music", icon: "musical-notes-outline", color: "#7B6EF6" },
  { id: "art", label: "Art", icon: "color-palette-outline", color: "#FFB800" },
  { id: "food", label: "Food", icon: "close", color: "#2ED47A" },
  { id: "others", label: "Others", icon: "apps-outline", color: "#4FC3F7" },
];

// Icon riêng cho FilterScreen (circle selector) - khớp đúng ảnh mẫu Filter
// (Food dùng icon dao-nĩa thay vì dấu X như ở chip Home/Map)
export const filterCategoryIcons = {
  sports: "football-outline",
  music: "musical-notes-outline",
  art: "color-palette-outline",
  food: "restaurant-outline",
  others: "apps-outline",
};

export const events = [
  {
    id: "1",
    title: "International Band Music Concert",
    date: "14 December, 2021",
    time: "Tuesday, 4:00PM - 9:00PM",
    location: "Gala Convention Center, 36 Guild Street London, UK",
    image: "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800",
    price: "$120",
    going: 20,
    organizer: "VanAdmin",
    about:
      "Enjoy your favorite dishe and a lovely your friends and family and have a great time. Food from local food trucks will be available for purchase.",
  },
  {
    id: "2",
    title: "Jo Malone London's Mother's Day",
    date: "1st May, Sat - 2:00 PM",
    time: "Sat, 2:00PM",
    location: "Radius Gallery, Santa Cruz, CA",
    image: "https://images.unsplash.com/photo-1519671482749-fd09be7ccebf?w=800",
    price: "$80",
    going: 12,
  },
  {
    id: "3",
    title: "A Virtual Evening of Smooth Jazz",
    date: "1st May, Sat - 2:00 PM",
    location: "Lot 13, Oakland, CA",
    image: "https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800",
    price: "$60",
    going: 8,
  },
  {
    id: "4",
    title: "Women's Leadership Conference 2021",
    date: "Sat, Apr 24 - 1:30 PM",
    location: "53 Bush St, San Francisco, CA",
    image: "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800",
    price: "$45",
    going: 30,
  },
  {
    id: "5",
    title: "International Kids Safe Parents Night Out",
    date: "Fri, Apr 23 - 6:00 PM",
    location: "Lot 13, Oakland, CA",
    image: "https://images.unsplash.com/photo-1511578314322-379afb476865?w=800",
    price: "$20",
    going: 15,
  },
  {
    id: "6",
    title: "Collectivity Plays the Music of Jimi",
    date: "Mon, Jun 21 - 10:00 PM",
    location: "Longboard Margarita Bar",
    image: "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800",
    price: "$35",
    going: 22,
  },
  {
    id: "7",
    title: "International Gala Music Festival",
    date: "Sun, Apr 25 - 10:15 AM",
    location: "36 Guild Street London, UK",
    image: "https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800",
    price: "$99",
    going: 40,
  },
];

export const notifications = [
  {
    id: "1",
    name: "James Wilson",
    action: "Invite Jo Malone London's Mother's",
    time: "Just now",
    avatar: "https://i.pravatar.cc/100?img=12",
    type: "invite",
  },
  {
    id: "2",
    name: "Adnan Safi",
    action: "Started following you",
    time: "5 min ago",
    avatar: "https://i.pravatar.cc/100?img=13",
    type: "follow",
  },
  {
    id: "3",
    name: "Joan Baker",
    action: "Invite A virtual Evening of Smooth Jazz",
    time: "20 min ago",
    avatar: "https://i.pravatar.cc/100?img=14",
    type: "invite",
  },
  {
    id: "4",
    name: "Ronald C. Kinch",
    action: "Like you events",
    time: "1 hr ago",
    avatar: "https://i.pravatar.cc/100?img=15",
    type: "like",
  },
  {
    id: "5",
    name: "Clara Tolson",
    action: "Join your Event Gala Music Festival",
    time: "9 hr ago",
    avatar: "https://i.pravatar.cc/100?img=16",
    type: "join",
  },
  {
    id: "6",
    name: "Jennifer Fritz",
    action: "Invite you International Kids Safe",
    time: "Tue, 5:10pm",
    avatar: "https://i.pravatar.cc/100?img=17",
    type: "invite",
  },
  {
    id: "7",
    name: "Eric G. Prickett",
    action: "Started following you",
    time: "Wed, 3:30pm",
    avatar: "https://i.pravatar.cc/100?img=18",
    type: "follow",
  },
];

export const friends = [
  { id: "1", name: "William Brown", followers: "2k Followers", avatar: "https://i.pravatar.cc/100?img=1", invited: true },
  { id: "2", name: "Ethan Taylor", followers: "56 Followers", avatar: "https://i.pravatar.cc/100?img=2", invited: false },
  { id: "3", name: "Daniel Miller", followers: "300 Followers", avatar: "https://i.pravatar.cc/100?img=3", invited: false },
  { id: "4", name: "James Wilson", followers: "5k Followers", avatar: "https://i.pravatar.cc/100?img=4", invited: true },
  { id: "5", name: "VanAdmin", followers: "402 Followers", avatar: "https://i.pravatar.cc/100?img=5", invited: true },
  { id: "6", name: "Lucas Anderson", followers: "893 Followers", avatar: "https://i.pravatar.cc/100?img=6", invited: true },
  { id: "7", name: "Henry Thomas", followers: "225 Followers", avatar: "https://i.pravatar.cc/100?img=7", invited: true },
  { id: "8", name: "Daniel Miller Nolan", followers: "322 Followers", avatar: "https://i.pravatar.cc/100?img=8", invited: false },
];

export const reviews = [
  {
    id: "1",
    name: "Lucas Anderson",
    date: "10 Feb",
    rating: 4,
    avatar: "https://i.pravatar.cc/100?img=20",
    text: "Cinemas is the ultimate experience to see new movies in Gold Class or Vmax. Find a cinema near you.",
  },
  {
    id: "2",
    name: "Angelina Zolly",
    date: "10 Feb",
    rating: 4,
    avatar: "https://i.pravatar.cc/100?img=21",
    text: "Cinemas is the ultimate experience to see new movies in Gold Class or Vmax. Find a cinema near you.",
  },
  {
    id: "3",
    name: "Zenifero Bolex",
    date: "10 Feb",
    rating: 5,
    avatar: "https://i.pravatar.cc/100?img=22",
    text: "Cinemas is the ultimate experience to see new movies in Gold Class or Vmax.",
  },
];

