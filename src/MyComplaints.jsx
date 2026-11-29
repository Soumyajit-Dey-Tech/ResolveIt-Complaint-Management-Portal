
import { useState } from 'react'

function MyComplaints({ complaints = [] }) {
  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')

  const filteredComplaints = complaints.filter((complaint) => {
    const query = search.trim().toLowerCase()

    const complaintId = `CMP-${String(complaint.id).slice(-6)}`

    const matchesSearch =
      String(complaint.title || '').toLowerCase().includes(query) ||
      String(complaint.category || '').toLowerCase().includes(query) ||
      String(complaint.description || '').toLowerCase().includes(query) ||
      String(complaint.id).toLowerCase().includes(query) ||
      complaintId.toLowerCase().includes(query)

    const matchesCategory =
      selectedCategory === 'All' ||
      complaint.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  return (
    <section className="my-complaints">
      <div className="page-heading">
        <div>
          <h2>My Complaints</h2>
          <p>View and track the complaints you have submitted.</p>
        </div>

        <span className="complaint-count">
          {filteredComplaints.length}{' '}
          {filteredComplaints.length === 1 ? 'complaint' : 'complaints'}
        </span>
      </div>

      <div className="complaint-filters">
        <input
          type="search"
          aria-label="Search complaints"
          placeholder="Search by title, category, description or ID..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          aria-label="Filter complaints by category"
          value={selectedCategory}
          onChange={(event) => setSelectedCategory(event.target.value)}
        >
          <option value="All">All Categories</option>
          <option value="IT Services">IT Services</option>
          <option value="Facilities">Facilities</option>
          <option value="Administration">Administration</option>
          <option value="Academic">Academic</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {filteredComplaints.length > 0 ? (
        <div className="complaints-table-wrapper">
          <table className="complaints-table">
            <thead>
              <tr>
                <th>Complaint ID</th>
                <th>Title</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredComplaints.map((complaint) => (
                <tr key={complaint.id}>
                  <td>CMP-{String(complaint.id).slice(-6)}</td>
                  <td>{complaint.title}</td>
                  <td>{complaint.category}</td>
                  <td>{complaint.priority}</td>
                  <td>
                    <span className="status pending">Pending</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-complaints">
          <h3>No complaints found</h3>
          <p>
            {complaints.length === 0
              ? 'You have not submitted any complaints yet. Submit one from the dashboard to get started.'
              : 'Try another search term or change the category filter.'}
          </p>
          {(search || selectedCategory !== 'All') && (
            <button
              type="button"
              className="primary-button"
              onClick={() => {
                setSearch('')
                setSelectedCategory('All')
              }}
            >
              Clear Filters
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export default MyComplaints
