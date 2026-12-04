import { useState } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation
} from 'react-router-dom'

import Navbar from './components/Navbar'
import BottomDock from './components/BottomDock'
import SideDrawer from './components/SideDrawer'
import RequireRole from './components/RequireRole'

import JoinClubModal from './components/JoinClubModal'
import CalendarModal from './components/CalendarModal'
import NotificationsModal from './components/NotificationsModal'
import ProfileModal from './components/ProfileModal'
import RegistrationModal from './components/RegistrationModal'
import MyRegistrations from './components/MyRegistrations'
import MyRsvps from './components/MyRsvps'
import MySaved from './components/MySaved'
import PreferencesModal from './components/PreferencesModal'
import AboutUsModal from './components/AboutUsModal'
import HelpModal from './components/HelpModal'
import SocialMediaModal from './components/SocialMediaModal'

import Home from './pages/Home'
import Clubs from './pages/Clubs'
import ClubPage from './pages/ClubPage'
import ClubAdmin from './pages/ClubAdmin'
import Spandan from './pages/Spandan'
import LostFound from './pages/LostFound'
import Wellness from './pages/Wellness'
import StudentProfile from './pages/StudentProfile'
import Login from './pages/Login'
import Register from './pages/Register'
import SuperAdmin from './pages/SuperAdmin'


function AppContent() {
  const location = useLocation()

  const isAuthPage =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/club-admin/login' ||
    location.pathname === '/super-admin/login'

  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false)
  const [isCalendarModalOpen, setIsCalendarModalOpen] = useState(false)
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)

  const [registrationData, setRegistrationData] = useState({
    isOpen: false,
    clubName: '',
    eventName: '',
    registrationType: 'Registration',
    eventId: null
  })

  const [isRegistrationsOpen, setIsRegistrationsOpen] = useState(false)
  const [isRsvpsOpen, setIsRsvpsOpen] = useState(false)
  const [isSavedOpen, setIsSavedOpen] = useState(false)
  const [isPreferencesOpen, setIsPreferencesOpen] = useState(false)
  const [isAboutOpen, setIsAboutOpen] = useState(false)
  const [isHelpOpen, setIsHelpOpen] = useState(false)
  const [isSocialOpen, setIsSocialOpen] = useState(false)


  return (
    <>
      {/* NAVBAR - hidden on login/register */}
      {!isAuthPage && (
        <Navbar
          onToggleMenu={() => setIsDrawerOpen(true)}
          onOpenProfile={() => setIsProfileModalOpen(true)}
        />
      )}


      {/* SIDE DRAWER - hidden on login/register */}
      {!isAuthPage && (
        <SideDrawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          onOpenAbout={() => setIsAboutOpen(true)}
          onOpenHelp={() => setIsHelpOpen(true)}
          onOpenSocial={() => setIsSocialOpen(true)}
        />
      )}


      <Routes>

        {/* AUTHENTICATION */}
        <Route
          path="/login"
          element={<Login portal="student" />}
        />

        <Route
          path="/club-admin/login"
          element={<Login portal="club-admin" />}
        />

        <Route
          path="/super-admin/login"
          element={<Login portal="super-admin" />}
        />

        <Route
          path="/register"
          element={<Register />}
        />


        {/* MAIN PAGES */}
        <Route
          path="/"
          element={
            <Home
              onRegister={(data) =>
                setRegistrationData({
                  isOpen: true,
                  clubName: data.clubName,
                  eventName: data.eventName,
                  registrationType: data.registrationType,
                  isClosed: data.isClosed,
                  eventId: data.eventId || null
                })
              }
            />
          }
        />

        <Route
          path="/clubs"
          element={<Clubs />}
        />

        <Route
          path="/profile"
          element={<StudentProfile />}
        />

        <Route
          path="/clubs/:clubId"
          element={
            <ClubPage
              onRegister={(data) =>
                setRegistrationData({
                  isOpen: true,
                  clubName: data.clubName,
                  eventName: data.eventName,
                  registrationType: data.registrationType,
                  isClosed: data.isClosed,
                  eventId: data.eventId || null
                })
              }
            />
          }
        />

        <Route
          path="/club-admin"
          element={
            <RequireRole roles={['club-admin', 'super-admin']}>
              <ClubAdmin />
            </RequireRole>
          }
        />

        <Route
          path="/club-admin/:clubId"
          element={
            <RequireRole roles={['club-admin', 'super-admin']}>
              <ClubAdmin />
            </RequireRole>
          }
        />

        <Route
          path="/fests/:festId"
          element={
            <Spandan
              onRegister={(data) =>
                setRegistrationData({
                  isOpen: true,
                  clubName: data.clubName,
                  eventName: data.eventName,
                  registrationType: data.registrationType,
                  isClosed: data.isClosed,
                  eventId: data.eventId || null
                })
              }
            />
          }
        />

        <Route
          path="/lost-found"
          element={<LostFound />}
        />

        <Route
          path="/wellness"
          element={<Wellness />}
        />

        <Route
          path="/super-admin"
          element={
            <RequireRole roles={['super-admin']}>
              <SuperAdmin />
            </RequireRole>
          }
        />

      </Routes>


      {/* EVERYTHING BELOW IS HIDDEN ON LOGIN/REGISTER */}

      {!isAuthPage && (
        <>
          <BottomDock
            onOpenNotifications={() =>
              setIsNotifModalOpen(true)
            }
            onOpenJoinClub={() =>
              setIsJoinModalOpen(true)
            }
            onOpenCalendar={() =>
              setIsCalendarModalOpen(true)
            }
          />


          <JoinClubModal
            isOpen={isJoinModalOpen}
            onClose={() =>
              setIsJoinModalOpen(false)
            }
          />


          <CalendarModal
            isOpen={isCalendarModalOpen}
            onClose={() =>
              setIsCalendarModalOpen(false)
            }
          />


          <NotificationsModal
            isOpen={isNotifModalOpen}
            onClose={() =>
              setIsNotifModalOpen(false)
            }
          />


          <ProfileModal
            isOpen={isProfileModalOpen}
            onClose={() =>
              setIsProfileModalOpen(false)
            }

            onOpenRegistrations={() => {
              setIsProfileModalOpen(false)
              setIsRegistrationsOpen(true)
            }}

            onOpenRsvps={() => {
              setIsProfileModalOpen(false)
              setIsRsvpsOpen(true)
            }}

            onOpenSaved={() => {
              setIsProfileModalOpen(false)
              setIsSavedOpen(true)
            }}

            onOpenPreferences={() => {
              setIsProfileModalOpen(false)
              setIsPreferencesOpen(true)
            }}
          />


          <RegistrationModal
            isOpen={registrationData.isOpen}
            clubName={registrationData.clubName}
            eventName={registrationData.eventName}
            eventId={registrationData.eventId}
            registrationType={
              registrationData.registrationType || 'single'
            }
            isClosed={registrationData.isClosed || false}
            onClose={() =>
              setRegistrationData({
                isOpen: false,
                clubName: '',
                eventName: '',
                registrationType: 'single',
                isClosed: false,
                eventId: null
              })
            }
          />


          <MyRegistrations
            isOpen={isRegistrationsOpen}
            onClose={() =>
              setIsRegistrationsOpen(false)
            }
          />


          <MyRsvps
            isOpen={isRsvpsOpen}
            onClose={() =>
              setIsRsvpsOpen(false)
            }
          />


          <MySaved
            isOpen={isSavedOpen}
            onClose={() =>
              setIsSavedOpen(false)
            }
          />


          <PreferencesModal
            isOpen={isPreferencesOpen}
            onClose={() =>
              setIsPreferencesOpen(false)
            }
          />


          <AboutUsModal
            isOpen={isAboutOpen}
            onClose={() => setIsAboutOpen(false)}
          />


          <HelpModal
            isOpen={isHelpOpen}
            onClose={() => setIsHelpOpen(false)}
          />


          <SocialMediaModal
            isOpen={isSocialOpen}
            onClose={() => setIsSocialOpen(false)}
          />

        </>
      )}

    </>
  )
}


function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  )
}


export default App