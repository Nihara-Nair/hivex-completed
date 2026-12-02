import { useEffect, useMemo, useState } from 'react'
import { isUserLoggedIn, getLoggedInStudent } from '../utils/auth'
import { lostFoundApi } from '../services/api'
import LoginRequiredModal from '../components/LoginRequiredModal'
import './LostFound.css'

const initialItems = [
  {
    id: 1,
    type: 'lost',
    itemName: 'Black Wallet',
    category: 'Accessories',
    location: 'College Library',
    date: '2026-09-22',
    description:
      'Black leather wallet with a few cards inside. It may have been left near the second-floor reading area.',
    status: 'active',
    postedBy: 'Demo Student',
    postedByEmail: 'student@hivex.local',
    createdAt: '2026-09-22T10:30:00'
  },
  {
    id: 2,
    type: 'found',
    itemName: 'Blue Water Bottle',
    category: 'Other',
    location: 'Sports Ground',
    date: '2026-09-23',
    description:
      'Blue insulated water bottle found near the basketball court after practice.',
    status: 'active',
    postedBy: 'Demo Student',
    postedByEmail: 'student@hivex.local',
    createdAt: '2026-09-22T10:30:00'
  },
  {
    id: 3,
    type: 'lost',
    itemName: 'College ID Card',
    category: 'Documents',
    location: 'Main Auditorium',
    date: '2026-09-21',
    description:
      'College identity card lost somewhere around the main auditorium during an event.',
    status: 'active',
    postedBy: 'Demo Student',
    postedByEmail: 'student@hivex.local',
    createdAt: '2026-09-22T10:30:00'
  }
]

const categories = [
  'All Categories',
  'Electronics',
  'Documents',
  'Books',
  'Bags',
  'Clothing',
  'Accessories',
  'Keys',
  'Other'
]

const locations = [
  'All Locations',
  'College Library',
  'Main Auditorium',
  'Canteen',
  'Sports Ground',
  'Classroom',
  'Seminar Hall',
  'Parking',
  'Other'
]

const mapBackendLostFoundItem = (doc) => ({
  id: doc._id,
  backendId: doc._id,
  type: doc.type,
  itemName: doc.title,
  category: doc.category,
  location: doc.location,
  date: doc.date,
  description: doc.description,
  image: doc.image || '',
  status: doc.status || 'active',
  postedBy: doc.studentId?.name || 'HiveX Student',
  postedByEmail: doc.studentId?.email || '',
  postedById: doc.studentId?._id || doc.studentId,
  createdAt: doc.createdAt
})

function LostFound() {
  const currentStudent = getLoggedInStudent() || {
    name: 'Current Student',
    email: 'student@hivex.local'
  }

  const [items, setItems] = useState(() => {
    const savedItems = localStorage.getItem('hivex-lost-found')

    if (savedItems) {
      return JSON.parse(savedItems)
    }

    localStorage.setItem('hivex-lost-found', JSON.stringify(initialItems))
    return initialItems
  })

  useEffect(() => {
    let isMounted = true
    const loadItems = async () => {
      try {
        const backendDocs = await lostFoundApi.getAll()
        if (!isMounted || !Array.isArray(backendDocs)) return

        const mapped = backendDocs.map(mapBackendLostFoundItem)
        setItems((prev) => {
          const localOnly = prev.filter((item) => !item.backendId)
          // Avoid duplicates if localOnly already synced to backend
          const filteredLocal = localOnly.filter(
            (loc) =>
              !mapped.some(
                (b) =>
                  b.itemName?.toLowerCase() === loc.itemName?.toLowerCase() &&
                  b.date === loc.date
              )
          )
          return [...mapped, ...filteredLocal]
        })
      } catch (err) {
        console.warn('Could not load Lost & Found items from backend:', err)
      }
    }

    loadItems()
    return () => {
      isMounted = false
    }
  }, [])

  const [searchText, setSearchText] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [selectedCategory, setSelectedCategory] =
    useState('All Categories')
  const [selectedLocation, setSelectedLocation] =
    useState('All Locations')

  const [isReportModalOpen, setIsReportModalOpen] =
    useState(false)

  const [authModal, setAuthModal] = useState({
    isOpen: false,
    actionName: ''
  })

  const [selectedItem, setSelectedItem] =
    useState(null)

  const [isContactModalOpen, setIsContactModalOpen] =
    useState(false)

  const [contactMessage, setContactMessage] =
    useState('')

  const [formData, setFormData] = useState({
    type: 'lost',
    itemName: '',
    category: 'Electronics',
    location: 'College Library',
    date: '',
    description: '',
    image: ''
  })

  /* =========================
     FILTERED ITEMS
  ========================= */

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const search = searchText.toLowerCase().trim()

      const matchesSearch =
        !search ||
        item.itemName.toLowerCase().includes(search) ||
        item.description.toLowerCase().includes(search) ||
        item.location.toLowerCase().includes(search) ||
        item.category.toLowerCase().includes(search)

      const matchesType =
        activeFilter === 'all' ||
        (activeFilter === 'returned' &&
          item.status === 'returned') ||
        (activeFilter !== 'returned' &&
          item.type === activeFilter &&
          item.status === 'active')

      const matchesCategory =
        selectedCategory === 'All Categories' ||
        item.category === selectedCategory

      const matchesLocation =
        selectedLocation === 'All Locations' ||
        item.location === selectedLocation

      return (
        matchesSearch &&
        matchesType &&
        matchesCategory &&
        matchesLocation
      )
    })
  }, [
    items,
    searchText,
    activeFilter,
    selectedCategory,
    selectedLocation
  ])

  /* =========================
     POSSIBLE MATCHES
  ========================= */

  const findPossibleMatches = (item) => {
    return items.filter((other) => {
      if (other.id === item.id) {
        return false
      }

      if (other.status === 'returned') {
        return false
      }

      if (other.type === item.type) {
        return false
      }

      const sameCategory =
        other.category === item.category

      const sameLocation =
        other.location === item.location

      const itemWords = item.itemName
        .toLowerCase()
        .split(/\s+/)

      const otherName =
        other.itemName.toLowerCase()

      const sameKeyword = itemWords.some(
        (word) =>
          word.length > 2 &&
          otherName.includes(word)
      )

      return (
        sameCategory &&
        (sameLocation || sameKeyword)
      )
    })
  }

  /* =========================
     FORM HANDLERS
  ========================= */

  const handleImageChange = (e) => {
    const file = e.target.files[0]

    if (!file) {
      return
    }

    if (!file.type.startsWith('image/')) {
      alert('Please select an image file.')
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      alert(
        'Please choose an image smaller than 2 MB.'
      )
      return
    }

    const reader = new FileReader()

    reader.onloadend = () => {
      setFormData((previous) => ({
        ...previous,
        image: reader.result
      }))
    }

    reader.readAsDataURL(file)
  }

  const handleFormChange = (e) => {
    const { name, value } = e.target

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  /* =========================
     SUBMIT LOST / FOUND REPORT
  ========================= */

  const handleReportSubmit = async (e) => {
    e.preventDefault()

    if (
      !formData.itemName.trim() ||
      !formData.location ||
      !formData.date ||
      !formData.description.trim()
    ) {
      alert('Please fill in all required fields.')
      return
    }

    let createdItem = null
    if (isUserLoggedIn()) {
      try {
        const res = await lostFoundApi.create({
          type: formData.type,
          title: formData.itemName.trim(),
          description: formData.description.trim(),
          category: formData.category,
          location: formData.location,
          date: formData.date,
          image: formData.image?.startsWith('data:') ? '' : (formData.image || '')
        })
        if (res?.item) {
          createdItem = {
            ...mapBackendLostFoundItem(res.item),
            // Keep temporary local preview for current session if uploaded
            image: res.item.image || formData.image || ''
          }
        }
      } catch (err) {
        alert(err?.message || 'Failed to report item to server.')
        return
      }
    }

    const newItem = createdItem || {
      id: Date.now(),
      type: formData.type,
      itemName: formData.itemName.trim(),
      category: formData.category,
      location: formData.location,
      date: formData.date,
      description: formData.description.trim(),
      image: formData.image,
      status: 'active',
      postedBy: currentStudent.name,
      postedByEmail: currentStudent.email,
      createdAt: new Date().toISOString()
    }

    const updatedItems = [
      newItem,
      ...items
    ]

    setItems(updatedItems)

    const localOnly = updatedItems.filter((it) => !it.backendId)
    localStorage.setItem(
      'hivex-lost-found',
      JSON.stringify(localOnly)
    )

    setFormData({
      type: 'lost',
      itemName: '',
      category: 'Electronics',
      location: 'College Library',
      date: '',
      description: '',
      image: ''
    })

    setIsReportModalOpen(false)

    alert(
      formData.type === 'lost'
        ? 'Lost item reported successfully! 🔎'
        : 'Found item reported successfully! 🎉'
    )
  }

  /* =========================
     MARK RETURNED
  ========================= */

  const handleMarkReturned = async (id) => {
    const target = items.find((item) => item.id === id)
    if (target?.backendId) {
      if (!isUserLoggedIn()) {
        setAuthModal({
          isOpen: true,
          actionName: 'mark this item as returned'
        })
        return
      }
      try {
        await lostFoundApi.markReturned(target.backendId)
      } catch (err) {
        alert(err?.message || 'Only the person who posted this item can mark it returned.')
        return
      }
    }

    const updatedItems = items.map((item) =>
      item.id === id
        ? {
            ...item,
            status: 'returned'
          }
        : item
    )

    setItems(updatedItems)

    const localOnly = updatedItems.filter((it) => !it.backendId)
    localStorage.setItem(
      'hivex-lost-found',
      JSON.stringify(localOnly)
    )

    setSelectedItem((previous) =>
      previous
        ? {
            ...previous,
            status: 'returned'
          }
        : previous
    )
  }

  /* =========================
     RESET FILTERS
  ========================= */

  const resetFilters = () => {
    setSearchText('')
    setActiveFilter('all')
    setSelectedCategory('All Categories')
    setSelectedLocation('All Locations')
  }

  /* =========================
     RENDER
  ========================= */

  return (
    <main className="lost-found-page fade-in">

      {/* =========================
          HERO
      ========================= */}

      <section className="lost-found-hero">

        <div className="lost-found-hero-content">

          <span className="lost-found-badge">
            🔎 CAMPUS LOST & FOUND
          </span>

          <h1>
            Lost something?
            <br />
            <span>Let's help you find it.</span>
          </h1>

          <p>
            Report lost items, share things you've found,
            and help fellow students reconnect with their
            belongings.
          </p>

        </div>

        <div className="lost-found-hero-icon">
          🔎
        </div>

      </section>


      {/* =========================
          SEARCH + FILTERS
      ========================= */}

      <section className="lost-found-controls">

        <div className="lost-found-search">

          <span>🔍</span>

          <input
            type="text"
            value={searchText}
            onChange={(e) =>
              setSearchText(e.target.value)
            }
            placeholder="Search item, location or category..."
          />

        </div>


        <div className="lost-found-filter-row">

          <div className="lost-found-type-filters">

            <button
              className={
                activeFilter === 'all'
                  ? 'active'
                  : ''
              }
              onClick={() =>
                setActiveFilter('all')
              }
            >
              All
            </button>

            <button
              className={
                activeFilter === 'lost'
                  ? 'active lost-filter'
                  : ''
              }
              onClick={() =>
                setActiveFilter('lost')
              }
            >
              🔴 Lost
            </button>

            <button
              className={
                activeFilter === 'found'
                  ? 'active found-filter'
                  : ''
              }
              onClick={() =>
                setActiveFilter('found')
              }
            >
              🟢 Found
            </button>

            <button
              className={
                activeFilter === 'returned'
                  ? 'active returned-filter'
                  : ''
              }
              onClick={() =>
                setActiveFilter('returned')
              }
            >
              ✓ Returned
            </button>

          </div>


          <div className="lost-found-selects">

            <select
              value={selectedCategory}
              onChange={(e) =>
                setSelectedCategory(e.target.value)
              }
            >
              {categories.map((category) => (
                <option
                  key={category}
                  value={category}
                >
                  {category}
                </option>
              ))}
            </select>


            <select
              value={selectedLocation}
              onChange={(e) =>
                setSelectedLocation(e.target.value)
              }
            >
              {locations.map((location) => (
                <option
                  key={location}
                  value={location}
                >
                  {location}
                </option>
              ))}
            </select>

          </div>

        </div>


        <button
          className="reset-filters-btn"
          onClick={resetFilters}
        >
          ↻ Reset Filters
        </button>

      </section>


      {/* =========================
          ACTION BAR
      ========================= */}

      <div className="lost-found-action-bar">

        <div>

          <h2>
            Campus Lost & Found
          </h2>

          <p>
            {filteredItems.length}{' '}
            {filteredItems.length === 1
              ? 'item'
              : 'items'}{' '}
            displayed
          </p>

        </div>


        <button
          type="button"
          className="report-item-btn"
          onClick={() => {
            if (!isUserLoggedIn()) {
              setAuthModal({
                isOpen: true,
                actionName: 'report and post lost & found notices'
              })
              return
            }
            setIsReportModalOpen(true)
          }}
        >
          ＋ Report Lost / Found
        </button>

      </div>


      {/* =========================
          ITEM CARDS
      ========================= */}

      <section className="lost-found-grid">

        {filteredItems.length === 0 ? (

          <div className="lost-found-empty">

            <span>🔎</span>

            <h3>
              No matching items found
            </h3>

            <p>
              Try changing your search or filters.
            </p>

            <button
              onClick={resetFilters}
            >
              Clear Filters
            </button>

          </div>

        ) : (

          filteredItems.map((item) => (

            <article
              className={`lost-found-card ${
                item.type
              } ${
                item.status === 'returned'
                  ? 'returned'
                  : ''
              }`}
              key={item.id}
            >

              <div className="lost-found-card-top">

                <span
                  className={`item-type-badge ${item.type}`}
                >
                  {item.type === 'lost'
                    ? '🔴 LOST'
                    : '🟢 FOUND'}
                </span>

                {item.status ===
                  'returned' && (
                  <span className="returned-badge">
                    ✓ RETURNED
                  </span>
                )}

              </div>


              {item.image ? (

                <div className="item-image-box">

                  <img
                    src={item.image}
                    alt={item.itemName}
                  />

                </div>

              ) : (

                <div className="item-icon-box">

                  {item.category ===
                  'Electronics'
                    ? '📱'
                    : item.category ===
                      'Documents'
                    ? '🪪'
                    : item.category ===
                      'Books'
                    ? '📚'
                    : item.category ===
                      'Bags'
                    ? '🎒'
                    : item.category ===
                      'Accessories'
                    ? '👛'
                    : item.category ===
                      'Keys'
                    ? '🔑'
                    : '📦'}

                </div>

              )}


              <h3>
                {item.itemName}
              </h3>

              <span className="item-category">
                {item.category}
              </span>

              <p className="item-description">
                {item.description}
              </p>


              <div className="item-meta">

                <span>
                  📍 {item.location}
                </span>

                <span>
                  📅 {item.date}
                </span>

                <span>
                  👤 {item.postedBy}
                </span>

              </div>


              <div className="item-card-actions">

                <button
                  type="button"
                  className="view-item-btn"
                  onClick={() =>
                    setSelectedItem(item)
                  }
                >
                  View Details →
                </button>


                {item.status !== 'returned' &&
                  item.postedByEmail !==
                    currentStudent.email && (

                  <button
                    type="button"
                    className="contact-item-btn"
                    onClick={() => {
                      if (!isUserLoggedIn()) {
                        setAuthModal({
                          isOpen: true,
                          actionName: 'contact the student or claim this item'
                        })
                        return
                      }
                      setSelectedItem(item)
                      setContactMessage('')
                      setIsContactModalOpen(true)
                    }}
                  >
                    💬 Contact
                  </button>

                )}

              </div>

            </article>

          ))

        )}

      </section>


      {/* =========================
          REPORT MODAL
      ========================= */}

      {isReportModalOpen && (

        <div
          className="lost-found-modal-backdrop"
          onClick={() =>
            setIsReportModalOpen(false)
          }
        >

          <div
            className="lost-found-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="lost-found-modal-header">

              <div>

                <span className="lost-found-modal-badge">
                  🔎 Lost & Found
                </span>

                <h2>
                  Report an Item
                </h2>

              </div>

              <button
                type="button"
                className="lost-found-close-btn"
                onClick={() =>
                  setIsReportModalOpen(false)
                }
              >
                ✕
              </button>

            </div>


            <form
              onSubmit={handleReportSubmit}
            >

              {/* TYPE */}

              <div className="report-type-selector">

                <button
                  type="button"
                  className={
                    formData.type === 'lost'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setFormData((previous) => ({
                      ...previous,
                      type: 'lost'
                    }))
                  }
                >
                  🔴

                  <span>
                    I Lost Something
                  </span>

                </button>


                <button
                  type="button"
                  className={
                    formData.type === 'found'
                      ? 'selected'
                      : ''
                  }
                  onClick={() =>
                    setFormData((previous) => ({
                      ...previous,
                      type: 'found'
                    }))
                  }
                >
                  🟢

                  <span>
                    I Found Something
                  </span>

                </button>

              </div>


              {/* ITEM NAME */}

              <div className="report-form-group">

                <label>
                  Item Name *
                </label>

                <input
                  type="text"
                  name="itemName"
                  value={formData.itemName}
                  onChange={handleFormChange}
                  placeholder="Example: Black Wallet"
                />

              </div>


              {/* CATEGORY + LOCATION */}

              <div className="report-form-row">

                <div className="report-form-group">

                  <label>
                    Category *
                  </label>

                  <select
                    name="category"
                    value={formData.category}
                    onChange={handleFormChange}
                  >

                    {categories
                      .filter(
                        (category) =>
                          category !==
                          'All Categories'
                      )
                      .map((category) => (
                        <option
                          key={category}
                          value={category}
                        >
                          {category}
                        </option>
                      ))}

                  </select>

                </div>


                <div className="report-form-group">

                  <label>
                    Location *
                  </label>

                  <select
                    name="location"
                    value={formData.location}
                    onChange={handleFormChange}
                  >

                    {locations
                      .filter(
                        (location) =>
                          location !==
                          'All Locations'
                      )
                      .map((location) => (
                        <option
                          key={location}
                          value={location}
                        >
                          {location}
                        </option>
                      ))}

                  </select>

                </div>

              </div>


              {/* DATE */}

              <div className="report-form-group">

                <label>
                  Date *
                </label>

                <input
                  type="date"
                  name="date"
                  value={formData.date}
                  onChange={handleFormChange}
                />

              </div>


              {/* DESCRIPTION */}

              <div className="report-form-group">

                <label>
                  Description *
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleFormChange}
                  placeholder="Describe the item, where it was lost/found, identifying details, etc."
                  rows="5"
                />

              </div>


              {/* IMAGE */}

              <div className="report-form-group">

                <label>
                  Item Photo
                </label>

                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageChange}
                />

                {formData.image && (

                  <div className="image-preview">

                    <img
                      src={formData.image}
                      alt="Item preview"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setFormData((previous) => ({
                          ...previous,
                          image: ''
                        }))
                      }
                    >
                      Remove Photo
                    </button>

                  </div>

                )}

                <small>
                  Optional • Maximum size: 2 MB
                </small>

              </div>


              {/* SUBMIT */}

              <button
                type="submit"
                className="submit-report-btn"
              >
                📤 Submit Report
              </button>

            </form>

          </div>

        </div>

      )}


      {/* =========================
          ITEM DETAILS MODAL
      ========================= */}

      {selectedItem && (

        <div
          className="lost-found-modal-backdrop"
          onClick={() =>
            setSelectedItem(null)
          }
        >

          <div
            className="lost-found-modal item-details-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="lost-found-modal-header">

              <div>

                <span
                  className={`lost-found-modal-badge ${
                    selectedItem.type
                  }`}
                >
                  {selectedItem.type ===
                  'lost'
                    ? '🔴 LOST ITEM'
                    : '🟢 FOUND ITEM'}
                </span>

                <h2>
                  {selectedItem.itemName}
                </h2>

              </div>

              <button
                type="button"
                className="lost-found-close-btn"
                onClick={() =>
                  setSelectedItem(null)
                }
              >
                ✕
              </button>

            </div>


            <div className="item-details-content">

              {selectedItem.image && (
                <div className="item-details-image">
                  <img
                    src={selectedItem.image}
                    alt={selectedItem.itemName}
                  />
                </div>
              )}


              <div className="item-details-icon">

                {selectedItem.category ===
                'Electronics'
                  ? '📱'
                  : selectedItem.category ===
                    'Documents'
                  ? '🪪'
                  : selectedItem.category ===
                    'Books'
                  ? '📚'
                  : selectedItem.category ===
                    'Bags'
                  ? '🎒'
                  : selectedItem.category ===
                    'Accessories'
                  ? '👛'
                  : selectedItem.category ===
                    'Keys'
                  ? '🔑'
                  : '📦'}

              </div>


              <div className="item-details-info">

                <div className="detail-row">

                  <strong>
                    Category
                  </strong>

                  <span>
                    {selectedItem.category}
                  </span>

                </div>


                <div className="detail-row">

                  <strong>
                    Location
                  </strong>

                  <span>
                    📍 {selectedItem.location}
                  </span>

                </div>


                <div className="detail-row">

                  <strong>
                    Date
                  </strong>

                  <span>
                    📅 {selectedItem.date}
                  </span>

                </div>


                <div className="detail-row">

                  <strong>
                    Status
                  </strong>

                  <span
                    className={
                      selectedItem.status ===
                      'returned'
                        ? 'detail-returned'
                        : 'detail-active'
                    }
                  >
                    {selectedItem.status ===
                    'returned'
                      ? '✓ Returned'
                      : 'Active'}
                  </span>

                </div>

              </div>


              <div className="item-detail-description">

                <h3>
                  Description
                </h3>

                <p>
                  {selectedItem.description}
                </p>

              </div>


              {/* POSSIBLE MATCHES */}

              {findPossibleMatches(
                selectedItem
              ).length > 0 && (

                <div className="possible-match-box">

                  <h3>
                    🔎 Possible Match Found
                  </h3>

                  <p>
                    HiveX found another Lost &
                    Found post that may be related
                    to this item.
                  </p>


                  {findPossibleMatches(
                    selectedItem
                  ).map((match) => (

                    <button
                      type="button"
                      key={match.id}
                      className="possible-match-item"
                      onClick={() =>
                        setSelectedItem(match)
                      }
                    >

                      <span>
                        {match.type === 'lost'
                          ? '🔴'
                          : '🟢'}
                      </span>

                      <div>

                        <strong>
                          {match.itemName}
                        </strong>

                        <small>
                          {match.location}
                          {' • '}
                          {match.date}
                        </small>

                      </div>

                      <span>
                        →
                      </span>

                    </button>

                  ))}

                </div>

              )}

            </div>


            {/* DETAILS ACTIONS */}

            <div className="item-detail-actions">

              {selectedItem.status !==
                'returned' && (

                <button
                  type="button"
                  className="mark-returned-btn"
                  onClick={() =>
                    handleMarkReturned(
                      selectedItem.id
                    )
                  }
                >
                  ✓ Mark as Returned
                </button>

              )}


              {(selectedItem.postedByEmail === currentStudent.email || currentStudent.role === 'super-admin') && (

                <button
                  type="button"
                  className="delete-item-btn"
                  onClick={async () => {

                    const confirmed =
                      window.confirm(
                        'Delete this Lost & Found post?'
                      )

                    if (!confirmed) {
                      return
                    }

                    if (selectedItem.backendId) {
                      try {
                        await lostFoundApi.delete(selectedItem.backendId)
                      } catch (err) {
                        alert(err?.message || 'Only Super Admin can delete Lost & Found posts from the server.')
                        return
                      }
                    }

                    const updatedItems =
                      items.filter(
                        (item) =>
                          item.id !==
                          selectedItem.id
                      )

                    setItems(updatedItems)

                    const localOnly = updatedItems.filter((it) => !it.backendId)
                    localStorage.setItem(
                      'hivex-lost-found',
                      JSON.stringify(localOnly)
                    )

                    setSelectedItem(null)
                  }}
                >
                  🗑️ Delete
                </button>

              )}


              <button
                type="button"
                className="close-detail-btn"
                onClick={() =>
                  setSelectedItem(null)
                }
              >
                Close
              </button>

            </div>

          </div>

        </div>

      )}


      {/* =========================
          CONTACT MODAL
      ========================= */}

      {isContactModalOpen &&
        selectedItem && (

        <div
          className="lost-found-modal-backdrop"
          onClick={() =>
            setIsContactModalOpen(false)
          }
        >

          <div
            className="lost-found-modal contact-modal"
            onClick={(e) =>
              e.stopPropagation()
            }
          >

            <div className="lost-found-modal-header">

              <div>

                <span className="lost-found-modal-badge">
                  💬 Contact
                </span>

                <h2>
                  Contact {selectedItem.postedBy}
                </h2>

              </div>

              <button
                type="button"
                className="lost-found-close-btn"
                onClick={() =>
                  setIsContactModalOpen(false)
                }
              >
                ✕
              </button>

            </div>


            <p className="contact-item-info">

              Regarding:{' '}

              <strong>
                {selectedItem.itemName}
              </strong>

            </p>


            <div className="report-form-group">

              <label>
                Your Message
              </label>

              <textarea
                value={contactMessage}
                onChange={(e) =>
                  setContactMessage(
                    e.target.value
                  )
                }
                placeholder="Example: I think this might be my wallet. Can you confirm the details?"
                rows="6"
              />

            </div>


            <button
              type="button"
              className="send-contact-btn"
              onClick={async () => {

                if (!contactMessage.trim()) {
                  alert(
                    'Please enter a message.'
                  )
                  return
                }

                if (selectedItem.backendId && isUserLoggedIn()) {
                  try {
                    await lostFoundApi.sendMessage(
                      selectedItem.backendId,
                      contactMessage.trim()
                    )
                  } catch (err) {
                    alert(err?.message || 'Failed to send message.')
                    return
                  }
                } else {
                  const savedMessages =
                    JSON.parse(
                      localStorage.getItem(
                        'hivex-lost-found-messages'
                      ) || '[]'
                    )

                  savedMessages.unshift({
                    id: Date.now(),
                    itemId: selectedItem.id,
                    itemName:
                      selectedItem.itemName,
                    senderName:
                      currentStudent.name,
                    senderEmail:
                      currentStudent.email,
                    recipientEmail:
                      selectedItem.postedByEmail,
                    message:
                      contactMessage.trim(),
                    createdAt:
                      new Date().toISOString()
                  })

                  localStorage.setItem(
                    'hivex-lost-found-messages',
                    JSON.stringify(
                      savedMessages
                    )
                  )
                }

                alert(
                  'Your message has been sent! 💬'
                )

                setContactMessage('')
                setIsContactModalOpen(false)
                setSelectedItem(null)
              }}
            >
              📤 Send Message
            </button>

          </div>

        </div>

      )}

      {/* AUTH GATE MODAL */}
      <LoginRequiredModal
        isOpen={authModal.isOpen}
        onClose={() => setAuthModal({ isOpen: false, actionName: '' })}
        actionName={authModal.actionName}
      />

    </main>
  )
}

export default LostFound