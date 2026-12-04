import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Search, 
  Filter, 
  Eye, 
  Edit3, 
  Trash2, 
  Building, 
  GraduationCap, 
  Layers, 
  ShieldCheck, 
  Calendar, 
  X, 
  Check, 
  AlertTriangle,
  RefreshCw,
  Camera,
  Database
} from 'lucide-react';

export default function StudentManagement({ onRefreshStats }) {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');

  // Modals
  const [viewStudent, setViewStudent] = useState(null);
  const [editStudent, setEditStudent] = useState(null);
  const [deleteStudent, setDeleteStudent] = useState(null);

  // Edit form state
  const [editFormData, setEditFormData] = useState({
    name: '',
    reg_no: '',
    department: '',
    degree: '',
    semester: '',
    section: ''
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState(null);

  // Delete state
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      let url = '/api/students?';
      if (searchQuery.trim()) url += `search=${encodeURIComponent(searchQuery.trim())}&`;
      if (departmentFilter !== 'All') url += `department=${encodeURIComponent(departmentFilter)}&`;

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setStudents(data.students || []);
      }
    } catch (e) {
      console.error("Error fetching students:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
  }, [searchQuery, departmentFilter]);

  // Open Detailed Profile Modal
  const handleOpenProfile = async (studentId) => {
    try {
      const res = await fetch(`/api/students/${studentId}`);
      if (res.ok) {
        const data = await res.json();
        setViewStudent(data);
      }
    } catch (err) {
      console.error("Failed to load student details:", err);
    }
  };

  // Open Edit Modal
  const handleOpenEdit = (student) => {
    setEditStudent(student);
    setEditFormData({
      name: student.name,
      reg_no: student.reg_no,
      department: student.department,
      degree: student.degree,
      semester: student.semester,
      section: student.section
    });
    setEditError(null);
  };

  // Submit Edit
  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editStudent) return;
    setEditLoading(true);
    setEditError(null);

    try {
      const res = await fetch(`/api/students/${editStudent.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editFormData)
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.detail || "Failed to update student.");
      }

      setEditStudent(null);
      fetchStudents();
      if (onRefreshStats) onRefreshStats();
    } catch (err) {
      setEditError(err.message || "Update error");
    } finally {
      setEditLoading(false);
    }
  };

  // Confirm Delete
  const handleConfirmDelete = async () => {
    if (!deleteStudent) return;
    setDeleteLoading(true);
    try {
      const res = await fetch(`/api/students/${deleteStudent.id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        setDeleteStudent(null);
        fetchStudents();
        if (onRefreshStats) onRefreshStats();
      }
    } catch (err) {
      console.error("Delete failed:", err);
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl md:text-2xl font-bold text-white">Student Directory & Face Profiles</h2>
          <p className="text-xs md:text-sm text-slate-400">
            View, search, edit, and inspect enrolled multi-angle biometric facial embeddings.
          </p>
        </div>

        <button
          onClick={fetchStudents}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 text-xs font-medium flex items-center gap-2 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Records
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="glass-panel p-4 rounded-2xl flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by student name, roll number, or department..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-900 border border-slate-800 focus:border-brand-500 text-sm text-white placeholder:text-slate-600 outline-none"
          />
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-500 shrink-0" />
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white outline-none w-full md:w-48"
          >
            <option value="All">All Departments</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Artificial Intelligence">Artificial Intelligence</option>
            <option value="Software Engineering">Software Engineering</option>
            <option value="Data Science">Data Science</option>
            <option value="Cybersecurity">Cybersecurity</option>
            <option value="Electrical Engineering">Electrical Engineering</option>
            <option value="Information Technology">Information Technology</option>
          </select>
        </div>
      </div>

      {/* Students Table */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-slate-800/80">
        <div className="overflow-x-auto">
          {students.length === 0 ? (
            <div className="py-16 text-center text-slate-500 space-y-2">
              <Users className="w-10 h-10 mx-auto text-slate-600" />
              <p className="text-sm">No registered students found.</p>
              <p className="text-xs text-slate-400">
                Enroll new students from the "Student Enrollment" tab.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 bg-slate-900/50 text-xs text-slate-400 font-semibold uppercase tracking-wider">
                  <th className="py-3.5 pl-4">Student</th>
                  <th className="py-3.5">Registration No.</th>
                  <th className="py-3.5">Department & Program</th>
                  <th className="py-3.5">Class / Section</th>
                  <th className="py-3.5">Enrolled Biometrics</th>
                  <th className="py-3.5 pr-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {students.map((student) => (
                  <tr key={student.id} className="hover:bg-slate-900/40 transition-colors">
                    {/* Student Avatar + Name */}
                    <td className="py-3.5 pl-4">
                      <div className="flex items-center gap-3">
                        {student.photo_url ? (
                          <img
                            src={student.photo_url}
                            alt={student.name}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-700 shadow-sm"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-center font-bold text-slate-400">
                            {student.name.charAt(0)}
                          </div>
                        )}
                        <div>
                          <div className="font-semibold text-white">{student.name}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1">
                            <ShieldCheck className="w-3 h-3 text-emerald-400" /> Consent Verified
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Registration No */}
                    <td className="py-3.5 font-mono text-xs text-brand-300 font-semibold">
                      {student.reg_no}
                    </td>

                    {/* Department & Degree */}
                    <td className="py-3.5">
                      <div className="text-xs text-slate-200 font-medium">{student.department}</div>
                      <div className="text-[11px] text-slate-400">{student.degree}</div>
                    </td>

                    {/* Semester & Section */}
                    <td className="py-3.5 text-xs text-slate-300">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 mr-1.5 font-medium">
                        {student.semester}
                      </span>
                      <span>Sec {student.section}</span>
                    </td>

                    {/* Biometrics Count */}
                    <td className="py-3.5">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-mono">
                        <Database className="w-3 h-3" />
                        <span>{student.sample_count || 1} Vectors</span>
                      </div>
                    </td>

                    {/* Action buttons */}
                    <td className="py-3.5 pr-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          onClick={() => handleOpenProfile(student.id)}
                          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-brand-500/20 hover:text-brand-300 text-slate-400 transition-colors"
                          title="View Profile & Face Samples"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleOpenEdit(student)}
                          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-sky-500/20 hover:text-sky-300 text-slate-400 transition-colors"
                          title="Edit Details"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => setDeleteStudent(student)}
                          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-red-500/20 hover:text-red-400 text-slate-400 transition-colors"
                          title="Delete Record"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* 1. View Face Profile Modal */}
      {viewStudent && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-2xl w-full p-6 space-y-6 shadow-2xl overflow-y-auto max-h-[90vh]">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-brand-400" />
                <h3 className="text-lg font-bold text-white">Registered Face Profile</h3>
              </div>
              <button
                onClick={() => setViewStudent(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Profile Overview */}
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
              {viewStudent.photo_url ? (
                <img
                  src={viewStudent.photo_url}
                  alt={viewStudent.name}
                  className="w-24 h-24 rounded-2xl object-cover border-2 border-brand-500/40 shadow-lg"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-slate-800 flex items-center justify-center font-bold text-2xl text-slate-400">
                  {viewStudent.name.charAt(0)}
                </div>
              )}
              <div className="space-y-1.5 text-center sm:text-left flex-1">
                <h4 className="text-xl font-bold text-white">{viewStudent.name}</h4>
                <div className="text-xs font-mono text-brand-400 font-semibold">
                  Registration No: {viewStudent.reg_no}
                </div>
                <div className="text-xs text-slate-300">
                  {viewStudent.department} • {viewStudent.degree}
                </div>
                <div className="text-xs text-slate-400">
                  Semester {viewStudent.semester} • Section {viewStudent.section}
                </div>
              </div>
            </div>

            {/* Biometric Samples Enrolled */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h5 className="text-xs font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-2">
                  <Camera className="w-3.5 h-3.5 text-sky-400" />
                  Captured Face Samples & Embeddings ({viewStudent.face_samples?.length || 0})
                </h5>
                <span className="text-[11px] font-mono text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                  128-D SFace Vectors Active
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {viewStudent.face_samples && viewStudent.face_samples.map((sample, idx) => (
                  <div key={idx} className="rounded-xl overflow-hidden border border-slate-800 bg-slate-950 p-2 space-y-1.5 text-center">
                    <img
                      src={sample.image_path}
                      alt={sample.pose_label}
                      className="w-full aspect-square object-cover rounded-lg border border-slate-800"
                    />
                    <div className="text-[11px] font-medium text-slate-300 truncate">
                      {sample.pose_label || `Angle #${idx+1}`}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Compliance Footer */}
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Biometric Consent Documented</span>
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                {new Date(viewStudent.created_at).toLocaleDateString()}
              </span>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setViewStudent(null)}
                className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Edit Student Details Modal */}
      {editStudent && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="bg-slate-900 border border-slate-800 rounded-3xl max-w-lg w-full p-6 space-y-5 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-sky-400" />
                <h3 className="text-lg font-bold text-white">Edit Student Details</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditStudent(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editError && (
              <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs">
                {editError}
              </div>
            )}

            <div className="space-y-4 text-xs">
              <div>
                <label className="text-slate-300 font-semibold block mb-1">Full Name</label>
                <input
                  type="text"
                  value={editFormData.name}
                  onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-brand-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="text-slate-300 font-semibold block mb-1">Registration Number</label>
                <input
                  type="text"
                  value={editFormData.reg_no}
                  onChange={(e) => setEditFormData({ ...editFormData, reg_no: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-brand-500 outline-none font-mono"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Department</label>
                  <input
                    type="text"
                    value={editFormData.department}
                    onChange={(e) => setEditFormData({ ...editFormData, department: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-brand-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Degree Program</label>
                  <input
                    type="text"
                    value={editFormData.degree}
                    onChange={(e) => setEditFormData({ ...editFormData, degree: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-brand-500 outline-none"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Semester</label>
                  <input
                    type="text"
                    value={editFormData.semester}
                    onChange={(e) => setEditFormData({ ...editFormData, semester: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-brand-500 outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="text-slate-300 font-semibold block mb-1">Section</label>
                  <input
                    type="text"
                    value={editFormData.section}
                    onChange={(e) => setEditFormData({ ...editFormData, section: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-sm text-white focus:border-brand-500 outline-none"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEditStudent(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={editLoading}
                className="px-5 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-brand-500/20"
              >
                {editLoading ? 'Saving Changes...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. Delete Confirmation Modal */}
      {deleteStudent && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-red-500/30 rounded-3xl max-w-md w-full p-6 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3 text-red-400">
              <div className="p-3 rounded-2xl bg-red-500/10 border border-red-500/20">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">Delete Student & Biometrics</h3>
                <p className="text-xs text-slate-400">Irreversible action</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Are you sure you want to permanently delete <strong className="text-white">{deleteStudent.name}</strong> ({deleteStudent.reg_no})? All associated 128-D face embeddings and image templates will be purged from the SQLite biometric database.
            </p>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={() => setDeleteStudent(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleteLoading}
                className="px-5 py-2 rounded-xl bg-red-500 hover:bg-red-600 text-white text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-red-500/20"
              >
                {deleteLoading ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
