import { Link } from "react-router-dom";
import { Icon } from "@iconify/react/dist/iconify.js";
import "../assets/css/staffdasoard.css";
import { useEffect, useRef, useState } from "react";

import axios from "axios";
import baseURL from "../utils/baseUrl";

const STAT_KEY_BY_SLUG = {
  "student-diary": "diarystat",
  notification: "notificationstat",
  holiday: "holidaystat",
  notes: "notesstat",
  assignment: "assignmentstat",
  event: "eventstat",
  timetable: "timetablestat",
};

const DASHBOARD_CARDS = [
 /* {
    slug: "dues-fees",
    label: "Dues fees",
    icon: "solar:wallet-money-bold-duotone",
    accent: "emerald",
  },*/
  {
    slug: "attendance",
    label: "Attendance",
    icon: "solar:clipboard-check-bold-duotone",
    accent: "sky",
  },
  {
    slug: "student-diary",
    label: "Diary",
    icon: "solar:notebook-bookmark-bold-duotone",
    accent: "rose",
  },
  {
    slug: "notification",
    label: "Notification",
    icon: "solar:bell-bing-bold-duotone",
    accent: "violet",
  },
  {
    slug: "timetable",
    label: "TimeTable",
    icon: "solar:calendar-mark-bold-duotone",
    accent: "amber",
  },
  {
    slug: "assignment",
    label: "Assignment",
    icon: "solar:document-text-bold-duotone",
    accent: "lime",
  },
  {
    slug: "notes",
    label: "Notes",
    icon: "solar:notebook-bold-duotone",
    accent: "cyan",
  },
  {
    slug: "event",
    label: "Event",
    icon: "solar:calendar-date-bold-duotone",
    accent: "orange",
  },
  {
    slug: "holiday",
    label: "Holiday",
    icon: "solar:calendar-minimalistic-bold-duotone",
    accent: "teal",
  },
  {
    slug: "periodic-test",
    label: "PeriodicTest",
    icon: "solar:checklist-bold-duotone",
    accent: "purple",
  },
  {
    slug: "about-school",
    label: "About School",
    icon: "solar:buildings-2-bold-duotone",
    accent: "slate",
  },
  
  {
    slug: "profile",
    label: "Profile",
    icon: "solar:user-circle-bold-duotone",
    accent: "indigo",
  },
  {
    slug: "emergency-contact",
    label: "Emergency call to Institute",
    icon: "solar:phone-calling-bold-duotone",
    accent: "red",
  },
];

const getStudentFullName = (student) => {
  if (!student) return "Student";
  const parts = [student.first_name, student.last_name].filter(Boolean);
  if (parts.length) return parts.join(" ");
  return student.name || "Student";
};

const resolvePhotoPath = (raw) => {
  if (!raw || typeof raw !== "string") return null;
  if (raw.startsWith("http")) return raw;
  return `${baseURL}${raw.startsWith("/") ? "" : "/"}${raw}`;
};

const resolveStudentPhotoUrl = (raw) => {
  if (!raw || typeof raw !== "string") return null;
  if (raw.startsWith("http")) return raw;
  return `${baseURL}/uploads/students/photoandsignature/${raw}`;
};

const getStudentPhotoUrl = (student) => {
  if (!student) return null;
  if (student.photo_url) return resolveStudentPhotoUrl(student.photo_url);
  const raw =
    student.student_photo ||
    student.profile_image ||
    student.profileImage ||
    student.image ||
    student.photo ||
    student.avatar ||
    student.photograph ||
    student.passport_photo;
  return resolvePhotoPath(raw);
};

const getSchoolNameFromInstitute = (payload) => {
  const record = payload?.data ?? payload;
  if (!record) return "";

  if (Array.isArray(record)) {
    return (
      record[0]?.school_name ||
      record[0]?.name ||
      record[0]?.institute_name ||
      ""
    );
  }

  return (
    record.school_name ||
    record.name ||
    record.institute_name ||
    record.institute?.name ||
    record.Institute?.name ||
    ""
  );
};

const DashBoardLayerTwo = () => {
  const [student, setStudent] = useState(null);
  const [allStat, setStat] = useState({});
  const [studentLoading, setStudentLoading] = useState(true);
  const [photoError, setPhotoError] = useState(false);
  const [photoVisible, setPhotoVisible] = useState(false);
  const [schoolName, setSchoolName] = useState("");
  const [supportStatement, setSupportStatement] = useState("");
  const [siblings, setSiblings] = useState([]);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [activeRegNo, setActiveRegNo] = useState(
    () => localStorage.getItem("reg_no")
  );
  const switchRef = useRef(null);

  const regNo = activeRegNo;
  const fullName = getStudentFullName(student);
  const photoUrl = getStudentPhotoUrl(student);
  const studentClass = student?.class_name || "—";
  const division = student?.division_name || "—";
  const canSwitchStudent = siblings.length > 1;

  useEffect(() => {
    const fetchStudentData = async () => {
      if (!regNo) {
        setStudent(null);
        setSiblings([]);
        setSchoolName("");
        setStudentLoading(false);
        return;
      }

      setStudentLoading(true);
      setSchoolName("");
      setSwitchOpen(false);
      try {
        const [personalRes, statRes] = await Promise.allSettled([
          axios.get(`${baseURL}/api/parmanent-personal-information/reg/${regNo}`),
          axios.get(`${baseURL}/api/student-dashboard/${regNo}`),
        ]);

        const personalRaw =
          personalRes.status === "fulfilled"
            ? personalRes.value.data?.data ?? personalRes.value.data ?? null
            : null;
        const personalData = Array.isArray(personalRaw)
          ? personalRaw[0] ?? null
          : personalRaw;
        const statData =
          statRes.status === "fulfilled"
            ? statRes.value.data?.data ?? {}
            : {};

        setStat(statData);
        setStudent(personalData);

        const contactNumber = personalData?.contact_number;
        if (contactNumber) {
          try {
            const { data } = await axios.get(
              `${baseURL}/api/parmanent-personal-information/email/${contactNumber}`
            );
            const list = Array.isArray(data?.data) ? data.data : [];
            setSiblings(list);
          } catch {
            setSiblings([]);
          }
        } else {
          setSiblings([]);
        }

        const classId = personalData?.class;
        if (classId) {
          try {
            const { data } = await axios.get(
              `${baseURL}/api/classwise-institute`,
              { params: { classid: classId } }
            );
            setSchoolName(getSchoolNameFromInstitute(data));
          } catch {
            setSchoolName("");
          }
        }
      } catch {
        setStudent(null);
        setSiblings([]);
        setSchoolName("");
      } finally {
        setStudentLoading(false);
      }
    };

    fetchStudentData();
  }, [regNo]);

  useEffect(() => {
    const fetchInstituteData = async () => {
      try {
        const { data } = await axios.get(`${baseURL}/api/institute`);
        const institute = data?.data?.[0];
        setSupportStatement(institute?.support_statement || "");
      } catch {
        setSupportStatement("");
      }
    };

    fetchInstituteData();
  }, []);

  useEffect(() => {
    setPhotoError(false);
    setPhotoVisible(false);
  }, [photoUrl]);

  useEffect(() => {
    if (!switchOpen) return undefined;

    const handleOutsideClick = (event) => {
      if (switchRef.current && !switchRef.current.contains(event.target)) {
        setSwitchOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, [switchOpen]);

  const handleSwitchStudent = (sibling) => {
    const nextReg = sibling?.reg_no != null ? String(sibling.reg_no) : "";
    if (!nextReg || nextReg === String(regNo)) {
      setSwitchOpen(false);
      return;
    }
    localStorage.setItem("reg_no", nextReg);
    setActiveRegNo(nextReg);
    setSwitchOpen(false);
  };

  return (
    <section className="staff-dashboard staff-dashboard--tiles-v2">
      {schoolName ? (
        <div className="sd-school-name">
          <p className="sd-school-name__text">{schoolName}</p>
        </div>
      ) : null}

      <div
        className={`sd-profile sd-profile--student${studentLoading ? " sd-profile--loading" : ""}`}
      >
        <div className="sd-profile__info">
          <h2 className="sd-profile__name">{fullName}</h2>
          <div className="sd-profile__details">
            <p className="sd-profile__detail">
              <Icon icon="solar:user-id-bold-duotone" aria-hidden />
              Reg No: {regNo || "—"}
            </p>
            <p className="sd-profile__detail">
              <Icon icon="solar:square-academic-cap-bold-duotone" aria-hidden />
              Class {studentClass} - {division}
            </p>
          </div>

          {photoUrl && !photoError ? (
            <button
              type="button"
              className="sd-profile__view-btn"
              onClick={() => setPhotoVisible(true)}
              aria-label="View photo"
            >
              <Icon icon="solar:gallery-bold-duotone" aria-hidden />
              View photo
            </button>
          ) : null}
        </div>

        {canSwitchStudent ? (
          <div className="sd-profile__actions">
            <div className="sd-switch-student" ref={switchRef}>
              <button
                type="button"
                className="sd-profile__switch-btn"
                onClick={() => setSwitchOpen((open) => !open)}
                aria-expanded={switchOpen}
                aria-haspopup="listbox"
                aria-label="Switch student"
              >
                <Icon icon="solar:users-group-rounded-bold-duotone" aria-hidden />
                Switch student
                <Icon
                  icon={
                    switchOpen
                      ? "solar:alt-arrow-up-bold"
                      : "solar:alt-arrow-down-bold"
                  }
                  aria-hidden
                />
              </button>

              {switchOpen ? (
                <ul className="sd-switch-student__menu" role="listbox">
                  {siblings.map((sibling) => {
                    const siblingReg = String(sibling?.reg_no ?? "");
                    const isActive = siblingReg === String(regNo);
                    return (
                      <li key={sibling?.id ?? siblingReg}>
                        <button
                          type="button"
                          className={`sd-switch-student__option${
                            isActive ? " sd-switch-student__option--active" : ""
                          }`}
                          onClick={() => handleSwitchStudent(sibling)}
                          role="option"
                          aria-selected={isActive}
                        >
                          <span>{getStudentFullName(sibling)}</span>
                          {isActive ? (
                            <Icon icon="solar:check-circle-bold" aria-hidden />
                          ) : null}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>

      {photoVisible && photoUrl && !photoError ? (
        <div
          className="sd-photo-popup"
          onClick={() => setPhotoVisible(false)}
          role="dialog"
          aria-modal="true"
          aria-label={`${fullName} photo`}
        >
          <div
            className="sd-photo-popup__card"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sd-photo-popup__header">
              <div className="sd-photo-popup__title-wrap">
                <Icon
                  icon="solar:user-circle-bold-duotone"
                  className="sd-photo-popup__title-icon"
                  aria-hidden
                />
                <p className="sd-photo-popup__title">Profile Photo</p>
              </div>
              <button
                type="button"
                className="sd-photo-popup__close"
                onClick={() => setPhotoVisible(false)}
                aria-label="Close photo"
              >
                <Icon icon="solar:close-circle-bold" aria-hidden />
              </button>
            </div>
            <div className="sd-photo-popup__body">
              <img
                src={photoUrl}
                alt={fullName}
                className="sd-photo-popup__img"
                onError={() => {
                  setPhotoError(true);
                  setPhotoVisible(false);
                }}
              />
            </div>
          </div>
        </div>
      ) : null}

      {supportStatement ? (
        <div className="sd-support-statement">
          <Icon
            icon="solar:info-circle-bold-duotone"
            className="sd-support-statement__icon"
            aria-hidden
          />
          <p className="sd-support-statement__text">{supportStatement}</p>
        </div>
      ) : null}

      <div className="sd-grid sd-grid--uniform">
        {DASHBOARD_CARDS.map(({ slug, label, icon, accent }) => {
          const statKey = STAT_KEY_BY_SLUG[slug];
          const count = statKey != null ? allStat?.[statKey] : null;

          return (
            <Link key={slug} to={slug} className="sd-tile sd-tile--uniform">
              {statKey != null && count != null ? (
                <span className="sd-tile__stat">{count}</span>
              ) : null}
              <div className={`sd-tile__icon-wrap sd-tile__icon-wrap--${accent}`}>
                <Icon icon={icon} aria-hidden />
              </div>
              <div className="sd-tile__body">
                <p className="sd-tile__label">{label}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
};

export default DashBoardLayerTwo;
