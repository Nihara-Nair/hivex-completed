export const clubs = [
  {
    id: 'folklok',
    name: 'Folklok',
    username: '@folklok',
    icon: '🎭',
    category: 'culture',
    description:
      'A cultural community that celebrates traditions, performing arts, drama, dance, and student talent at Fergusson College.',

    posts: [
      {
        id: 1,
        type: 'event',
        title: 'Folklok Annual Folk Dance & Drama Auditions 🎭',
        content:
          'Auditions are officially open for actors, scriptwriters, folk dancers, and backstage crew for the upcoming annual cultural showcase!',
        likes: 42,
        comments: 8,
        actionText: 'Register Now',
        registrationType: 'single',
        eventDate: 'OCT 18',
        eventTime: '02:00 PM',
        eventLocation: 'Fergusson Open Air Theatre (OAT)',
        imageUrl: 'https://images.unsplash.com/photo-1460723237483-7a6dc9d0b212?w=800&auto=format&fit=crop&q=60'
      },
      {
        id: 2,
        type: 'announcement',
        title: 'Traditional Folk Heritage Workshop',
        content:
          'Folklok welcomes all new FY & SY students interested in performing arts, folk instruments, and creative cultural expressions. No prior experience required!',
        likes: 34,
        comments: 5
      }
    ]
  },

  {
    id: 'sathi',
    name: 'Sathi',
    username: '@sathi',
    icon: '🤝',
    category: 'social',
    description:
      'A student initiative that supports visually impaired students by providing scribe assistance during examinations and academic activities.',

    posts: [
      {
        id: 1,
        type: 'volunteer',
        title: 'Sathi Exam Scribe Volunteers Required 🤝',
        content:
          'Sathi is looking for dedicated student volunteers who can assist visually impaired students as examination scribes for the upcoming semester exams.',
        likes: 68,
        comments: 12,
        actionText: 'Register as Volunteer',
        registrationType: 'volunteer',
        eventDate: 'OCT 20',
        eventTime: '11:00 AM',
        eventLocation: 'Fergusson Seminar Hall 1'
      },
      {
        id: 2,
        type: 'announcement',
        title: 'Audio Textbook & Academic Recording Drive',
        content:
          'Join our voice recording sessions to convert reference books into audiobooks for students with visual challenges. Flexible timings at the library audio booth.',
        likes: 45,
        comments: 7
      }
    ]
  },

  {
    id: 'volleyball',
    name: 'Volleyball Club',
    username: '@volleyballclub',
    icon: '🏐',
    category: 'sport',
    description:
      'A sports community for students interested in volleyball training, team selections, inter-college matches, and tournaments.',

    posts: [
      {
        id: 1,
        type: 'event',
        title: 'Inter-College 6-a-side Volleyball Championship 🏐',
        content:
          'Registrations are live for the Annual Volleyball Trophy! Form your 6-player squad (+2 subs) with classmates and register your team roster.',
        likes: 89,
        comments: 16,
        actionText: 'Register Team Now',
        registrationType: 'team',
        eventDate: 'OCT 18',
        eventTime: '03:30 PM',
        eventLocation: 'Gymkhana Volleyball Court',
        imageUrl: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?w=800&auto=format&fit=crop&q=60'
      },
      {
        id: 2,
        type: 'event',
        title: 'Volleyball College Team Selection Trials',
        content:
          'Individual player trials for the Fergusson College Volleyball Varsity team. Bring your college sports kit and ID card.',
        likes: 54,
        comments: 9,
        actionText: 'Register Now',
        registrationType: 'single',
        eventDate: 'OCT 22',
        eventTime: '04:00 PM',
        eventLocation: 'Main Sports Ground'
      }
    ]
  },

  {
    id: 'basketball',
    name: 'Basketball Club',
    username: '@basketballclub',
    icon: '🏀',
    category: 'sport',
    description:
      'A sports community for students interested in basketball training, 3x3 tournaments, and collegiate leagues.',

    posts: [
      {
        id: 1,
        type: 'event',
        title: 'Intra-College 3x3 Basketball Championship 🏀',
        content:
          'High-intensity 3-on-3 full court basketball tournament under floodlights. Register your 3-4 player team to compete for the gold medal!',
        likes: 112,
        comments: 24,
        actionText: 'Register Team Now',
        registrationType: 'team',
        eventDate: 'OCT 21',
        eventTime: '05:00 PM',
        eventLocation: 'Fergusson Floodlit Basketball Court',
        imageUrl: 'https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800&auto=format&fit=crop&q=60'
      },
      {
        id: 2,
        type: 'event',
        title: 'Varsity Basketball Selection Trials (Individual)',
        content:
          'Singles assessment on shooting drills, agility, and half-court scrimmage. Open to all degree students.',
        likes: 67,
        comments: 11,
        actionText: 'Register Now',
        registrationType: 'single',
        eventDate: 'OCT 15',
        eventTime: '04:00 PM',
        eventLocation: 'Gymkhana Basketball Court'
      }
    ]
  },

  {
    id: 'readers',
    name: 'Readers Club',
    username: '@readersclub',
    icon: '📚',
    category: 'culture',
    description:
      'A community for students who enjoy books, literature discussions, creative writing, and book exchange circles.',

    posts: [
      {
        id: 1,
        type: 'event',
        title: 'Monthly Book Reading & Literature Circle 📚',
        content:
          'Join us for this month’s book circle exploring contemporary Indian fiction and sci-fi classics. Bring your favorite book to discuss!',
        likes: 48,
        comments: 10,
        actionText: 'Register Now',
        registrationType: 'single',
        eventDate: 'OCT 26',
        eventTime: '03:30 PM',
        eventLocation: 'Fergusson College Central Library Reading Hall'
      },
      {
        id: 2,
        type: 'announcement',
        title: 'Readers Club Book Swap & Review Desk',
        content:
          'Have books you’ve finished reading? Bring them to the SAC room desk to swap with fellow students all week!',
        likes: 39,
        comments: 6
      }
    ]
  }
]