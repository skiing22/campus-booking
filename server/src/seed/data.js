export const DEMO_EMAILS = {
  requester: 'student@demo.campus',
  admin: 'admin@demo.campus',
  superadmin: 'super@demo.campus',
};

export const people = [
  { key: 'student', name: 'Demo Student', email: DEMO_EMAILS.requester, role: 'requester', department: 'Computer Science' },
  { key: 'admin', name: 'Demo Admin', email: DEMO_EMAILS.admin, role: 'admin', department: 'Facilities Office' },
  { key: 'super', name: 'Demo Super Admin', email: DEMO_EMAILS.superadmin, role: 'superadmin', department: 'Administration' },
  { key: 'priya', name: 'Priya Nair', email: 'priya@demo.campus', role: 'admin', department: 'Student Affairs' },
  { key: 'asha', name: 'Asha Menon', email: 'asha@demo.campus', role: 'requester', department: 'Electronics' },
  { key: 'rahul', name: 'Rahul Verma', email: 'rahul@demo.campus', role: 'requester', department: 'Cultural Club' },
];

const defaults = { opensAt: '08:00', closesAt: '20:00', requiresApproval: true, managers: ['admin'] };

export const facilities = [
  { ...defaults, name: 'Main Auditorium', type: 'auditorium', building: 'Administrative Block', room: 'A-101', capacity: 500, amenities: ['Air Conditioning', 'Stage', 'Green Room'], equipment: ['Projector', 'Microphone', 'Speakers'], description: 'Large auditorium for conferences, talks and cultural events.' },
  { ...defaults, name: 'Seminar Hall 1', type: 'seminar_hall', building: 'Academic Block', room: 'C-105', capacity: 100, amenities: ['Air Conditioning', 'WiFi'], equipment: ['Projector', 'Microphone', 'Laser Pointer'], description: 'Tiered hall for lectures and presentations.' },
  { ...defaults, name: 'Seminar Hall 2', type: 'seminar_hall', building: 'Academic Block', room: 'C-205', capacity: 80, amenities: ['WiFi', 'Whiteboard'], equipment: ['Projector', 'Microphone'], description: 'Flat hall with movable chairs, good for workshops.' },
  { ...defaults, name: 'Conference Room A', type: 'conference_room', building: 'Academic Block', room: 'B-201', capacity: 30, amenities: ['Air Conditioning', 'Whiteboard', 'WiFi'], equipment: ['TV Screen', 'Conference Phone'], description: 'Meeting room with video calling.' },
  { ...defaults, name: 'Discussion Room', type: 'conference_room', building: 'Central Library', room: 'L-12', capacity: 10, requiresApproval: false, amenities: ['Whiteboard', 'WiFi'], equipment: ['TV Screen'], description: 'Small room for group study. Confirmed at once, no approval needed.' },
  { ...defaults, name: 'Computer Lab', type: 'laboratory', building: 'IT Complex', room: 'T-301', capacity: 60, amenities: ['Air Conditioning', 'WiFi', '60 PCs'], equipment: ['Projector'], description: 'Lab for coding contests and hands-on sessions.' },
  { ...defaults, name: 'Sports Ground', type: 'sports_ground', building: 'Sports Complex', room: 'Field 1', capacity: 200, managers: ['admin', 'priya'], opensAt: '06:00', closesAt: '21:00', amenities: ['Floodlights', 'Changing Rooms'], equipment: ['Football Goals', 'Cricket Kit'], description: 'Open ground for matches and practice.' },
  { ...defaults, name: 'Open Air Theatre', type: 'other', building: 'Student Centre', room: 'Outdoor', capacity: 800, managers: ['admin', 'priya'], opensAt: '10:00', closesAt: '22:00', amenities: ['Stage', 'Floodlights'], equipment: ['Speakers', 'Microphone'], description: 'Outdoor stage for fests and music nights.' },
];

// inDays counts from today, so the demo never looks old.
export const bookings = [
  { by: 'student', at: 'Seminar Hall 1', inDays: 2, from: '10:00', to: '12:00', status: 'approved', eventType: 'workshop', attendees: 60, purpose: 'Git and GitHub Workshop' },
  { by: 'student', at: 'Conference Room A', inDays: 3, from: '14:00', to: '15:30', status: 'pending', eventType: 'meeting', attendees: 12, purpose: 'Project Review Meeting' },
  { by: 'student', at: 'Main Auditorium', inDays: 5, from: '17:00', to: '20:00', status: 'rejected', eventType: 'cultural', attendees: 300, purpose: 'Movie Night', decisionNote: 'The auditorium is closed for sound repair that evening.' },
  { by: 'student', at: 'Discussion Room', inDays: 1, from: '16:00', to: '18:00', status: 'approved', eventType: 'academic', attendees: 6, purpose: 'Database Group Study' },
  { by: 'asha', at: 'Seminar Hall 1', inDays: 2, from: '14:00', to: '16:00', status: 'pending', eventType: 'seminar', attendees: 80, purpose: 'VLSI Design Talk', equipment: ['Projector', 'Microphone'], notes: 'Guest speaker needs a collar mic.' },
  { by: 'asha', at: 'Computer Lab', inDays: 4, from: '09:00', to: '13:00', status: 'pending', eventType: 'workshop', attendees: 45, purpose: 'Arduino Hands-on Session', equipment: ['Projector'] },
  { by: 'asha', at: 'Main Auditorium', inDays: 2, from: '09:00', to: '13:00', status: 'approved', eventType: 'conference', attendees: 350, purpose: 'Annual Tech Conference' },
  { by: 'asha', at: 'Seminar Hall 2', inDays: 6, from: '11:00', to: '13:00', status: 'approved', eventType: 'seminar', attendees: 50, purpose: 'Research Paper Reading' },
  { by: 'rahul', at: 'Open Air Theatre', inDays: 7, from: '18:00', to: '22:00', status: 'approved', eventType: 'cultural', attendees: 600, purpose: 'Winter Music Night' },
  { by: 'rahul', at: 'Sports Ground', inDays: 1, from: '06:00', to: '09:00', status: 'approved', eventType: 'sports', attendees: 40, purpose: 'Football Practice' },
  { by: 'rahul', at: 'Sports Ground', inDays: 3, from: '16:00', to: '19:00', status: 'pending', eventType: 'sports', attendees: 60, purpose: 'Inter-Hostel Cricket Match', equipment: ['Cricket Kit'] },
  { by: 'rahul', at: 'Main Auditorium', inDays: 9, from: '15:00', to: '19:00', status: 'pending', eventType: 'cultural', attendees: 250, purpose: 'Drama Club Rehearsal', equipment: ['Microphone', 'Speakers'] },
  { by: 'rahul', at: 'Conference Room A', inDays: 2, from: '10:00', to: '11:00', status: 'approved', eventType: 'meeting', attendees: 15, purpose: 'Fest Planning Meeting' },
  { by: 'asha', at: 'Computer Lab', inDays: 8, from: '14:00', to: '17:00', status: 'approved', eventType: 'academic', attendees: 55, purpose: 'Coding Contest' },
];
