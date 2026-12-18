import { useEffect, useState } from "react";
import {
  fetchPetHealthRecords,
  fetchPetOwners,
  fetchPets,
  savePet,
  savePetHealthRecord
} from "../pets";

const emptyPet = { owner_id: "", name: "", species: "", breed: "", birth_date: "", sex: "", notes: "" };
const emptyRecord = { record_type: "vaccination", title: "", record_date: new Date().toISOString().slice(0, 10), details: "", next_due_date: "" };

function petAge(birthDate) {
  if (!birthDate) return "Age not recorded";
  const birth = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return "Age not recorded";
  const today = new Date();
  let years = today.getFullYear() - birth.getFullYear();
  let months = today.getMonth() - birth.getMonth();
  if (today.getDate() < birth.getDate()) months -= 1;
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  if (years < 0) return "Birth date is in the future";
  return years > 0 ? `${years} yr${years === 1 ? "" : "s"}${months ? ` ${months} mo` : ""}` : `${months} mo`;
}

function Pets() {
  const [owners, setOwners] = useState([]);
  const [pets, setPets] = useState([]);
  const [selectedPet, setSelectedPet] = useState(null);
  const [records, setRecords] = useState([]);
  const [ownerSearch, setOwnerSearch] = useState("");
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState("");
  const [petForm, setPetForm] = useState(emptyPet);
  const [recordForm, setRecordForm] = useState(emptyRecord);
  const [editingRecordId, setEditingRecordId] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingPet, setSavingPet] = useState(false);
  const [savingRecord, setSavingRecord] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const reload = async (petSearch = search, selectedOwner = ownerFilter) => {
    const [ownerItems, petItems] = await Promise.all([
      fetchPetOwners(ownerSearch),
      fetchPets({ search: petSearch, ownerId: selectedOwner })
    ]);
    setOwners(ownerItems);
    setPets(petItems);
    setOwnerFilter(selectedOwner);
    if (selectedPet && !petItems.some(item => item.id === selectedPet.id)) {
      setSelectedPet(null);
      setRecords([]);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([fetchPetOwners(), fetchPets()])
      .then(([ownerItems, petItems]) => {
        if (!active) return;
        setOwners(ownerItems);
        setPets(petItems);
      })
      .catch(loadError => {
        if (active) setError(`Unable to load pet records: ${loadError.message}`);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const selectPet = async pet => {
    setSelectedPet(pet);
    setPetForm({
      owner_id: pet.owner_id,
      name: pet.name,
      species: pet.species,
      breed: pet.breed ?? "",
      birth_date: pet.birth_date ?? "",
      sex: pet.sex ?? "",
      notes: pet.notes ?? ""
    });
    setError("");
    try {
      setRecords(await fetchPetHealthRecords(pet.id));
    } catch (loadError) {
      setError(`Unable to load this pet's history: ${loadError.message}`);
      setRecords([]);
    }
  };

  const submitPet = async event => {
    event.preventDefault();
    setSavingPet(true);
    setError("");
    setNotice("");
    try {
      const saved = await savePet(petForm, selectedPet?.id ?? "");
      setSelectedPet(saved);
      setNotice(`${saved.name}'s profile saved.`);
      await reload();
      setPetForm({
        owner_id: saved.owner_id,
        name: saved.name,
        species: saved.species,
        breed: saved.breed ?? "",
        birth_date: saved.birth_date ?? "",
        sex: saved.sex ?? "",
        notes: saved.notes ?? ""
      });
    } catch (saveError) {
      setError(`Unable to save pet profile: ${saveError.message}`);
    } finally {
      setSavingPet(false);
    }
  };

  const resetPetForm = () => {
    setSelectedPet(null);
    setRecords([]);
    setPetForm({ ...emptyPet, owner_id: owners[0]?.id ?? "" });
    setRecordForm(emptyRecord);
    setEditingRecordId("");
    setError("");
  };

  const submitHealthRecord = async event => {
    event.preventDefault();
    if (!selectedPet) return;
    setSavingRecord(true);
    setError("");
    setNotice("");
    try {
      await savePetHealthRecord(selectedPet.id, recordForm, editingRecordId);
      setRecords(await fetchPetHealthRecords(selectedPet.id));
      setRecordForm(emptyRecord);
      setEditingRecordId("");
      setNotice("Pet health record saved.");
    } catch (saveError) {
      setError(`Unable to save health record: ${saveError.message}`);
    } finally {
      setSavingRecord(false);
    }
  };

  const editRecord = record => {
    setEditingRecordId(record.id);
    setRecordForm({
      record_type: record.record_type,
      title: record.title,
      record_date: String(record.record_date).slice(0, 10),
      details: record.details ?? "",
      next_due_date: record.next_due_date ? String(record.next_due_date).slice(0, 10) : ""
    });
  };

  return (
    <main className="pets-admin-page px-5 py-8">
      <header className="admin-page-heading">
        <div>
          <p className="admin-eyebrow">CLIENT &amp; PET RECORDS</p>
          <h1>Pet owner management</h1>
          <p>Search client accounts, manage pet profiles, and maintain vaccination and medical history.</p>
        </div>
      </header>
      {error && <p className="admin-error mt-5" role="alert">{error}</p>}
      {notice && <p className="admin-notice mt-5" role="status">{notice}</p>}

      <section className="pet-admin-panel mt-6">
        <h2>Find a pet owner or pet</h2>
        <form
          className="pet-search-form mt-4"
          onSubmit={async event => {
            event.preventDefault();
            setError("");
            try {
              await reload(search, ownerFilter);
            } catch (searchError) {
              setError(`Unable to search records: ${searchError.message}`);
            }
          }}
        >
          <label>
            Owner name, email, or phone
            <input value={ownerSearch} onChange={event => setOwnerSearch(event.target.value)} />
          </label>
          <label>
            Pet, species, breed, or owner
            <input value={search} onChange={event => setSearch(event.target.value)} />
          </label>
          <label>
            Filter by owner
            <select value={ownerFilter} onChange={event => setOwnerFilter(event.target.value)}>
              <option value="">All owners</option>
              {owners.map(owner => (
                <option key={owner.id} value={owner.id}>{owner.username} · {owner.email}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="admin-primary-button">Search</button>
        </form>
      </section>

      <div className="pet-admin-columns mt-6">
        <section className="pet-admin-panel">
          <div className="pet-panel-heading">
            <h2>{selectedPet ? "Edit pet profile" : "Add pet profile"}</h2>
            {selectedPet && <button type="button" className="admin-secondary-button" onClick={resetPetForm}>New pet</button>}
          </div>
          <form className="pet-form mt-4" onSubmit={submitPet}>
            <label>
              Pet owner
              <select
                required
                value={petForm.owner_id}
                onChange={event => setPetForm(current => ({ ...current, owner_id: event.target.value }))}
              >
                <option value="" disabled>Select a client</option>
                {owners.map(owner => (
                  <option key={owner.id} value={owner.id}>{owner.username} · {owner.email}</option>
                ))}
              </select>
            </label>
            <label>
              Pet name
              <input required maxLength={120} value={petForm.name} onChange={event => setPetForm(current => ({ ...current, name: event.target.value }))} />
            </label>
            <label>
              Species
              <input required maxLength={80} placeholder="Dog or cat" value={petForm.species} onChange={event => setPetForm(current => ({ ...current, species: event.target.value }))} />
            </label>
            <label>
              Breed
              <input maxLength={120} placeholder="e.g., Persian or Shih Tzu" value={petForm.breed} onChange={event => setPetForm(current => ({ ...current, breed: event.target.value }))} />
            </label>
            <div className="pet-form-paired-fields">
              <label>
                Date of birth
                <input type="date" max={new Date().toISOString().slice(0, 10)} value={petForm.birth_date} onChange={event => setPetForm(current => ({ ...current, birth_date: event.target.value }))} />
                <small>{petAge(petForm.birth_date)}</small>
              </label>
              <label>
                Sex
                <input maxLength={30} value={petForm.sex} onChange={event => setPetForm(current => ({ ...current, sex: event.target.value }))} />
              </label>
            </div>
            <label className="pet-form-wide">
              Notes
              <textarea rows={3} maxLength={2000} value={petForm.notes} onChange={event => setPetForm(current => ({ ...current, notes: event.target.value }))} />
            </label>
            <button type="submit" className="admin-primary-button" disabled={savingPet || owners.length === 0}>
              {savingPet ? "Saving..." : selectedPet ? "Save pet changes" : "Add pet"}
            </button>
          </form>
          {owners.length === 0 && !loading && <p className="admin-empty mt-4">No client accounts found. Search for an owner first.</p>}
        </section>

        <section className="pet-admin-panel">
          <h2>Pet profiles <span className="pet-count">{pets.length}</span></h2>
          {loading ? (
            <p className="admin-empty mt-4">Loading pet profiles...</p>
          ) : pets.length === 0 ? (
            <p className="admin-empty mt-4">No pet profiles match. Add one or adjust your search.</p>
          ) : (
            <div className="pet-list mt-4">
              {pets.map(pet => (
                <button
                  type="button"
                  className={`pet-list-item${selectedPet?.id === pet.id ? " is-selected" : ""}`}
                  key={pet.id}
                  onClick={() => selectPet(pet)}
                >
                  <strong>{pet.name} · {pet.species}</strong>
                  <span>{pet.breed || "Breed not recorded"} · {petAge(pet.birth_date)}</span>
                  <span>Owner: {pet.owner_name} ({pet.owner_email})</span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedPet && (
        <section className="pet-admin-panel mt-6">
          <h2>{selectedPet.name}: vaccination &amp; medical history</h2>
          <div className="pet-history-grid mt-4">
            <form className="pet-form" onSubmit={submitHealthRecord}>
              <label>
                Record type
                <select value={recordForm.record_type} onChange={event => setRecordForm(current => ({ ...current, record_type: event.target.value }))}>
                  <option value="vaccination">Vaccination</option>
                  <option value="medical">Medical history</option>
                </select>
              </label>
              <label>
                Record title
                <input required maxLength={160} value={recordForm.title} onChange={event => setRecordForm(current => ({ ...current, title: event.target.value }))} />
              </label>
              <label>
                Date
                <input required type="date" value={recordForm.record_date} onChange={event => setRecordForm(current => ({ ...current, record_date: event.target.value }))} />
              </label>
              <label>
                Next due date (vaccination/follow-up)
                <input type="date" value={recordForm.next_due_date} onChange={event => setRecordForm(current => ({ ...current, next_due_date: event.target.value }))} />
              </label>
              <label className="pet-form-wide">
                Details
                <textarea rows={3} maxLength={2000} value={recordForm.details} onChange={event => setRecordForm(current => ({ ...current, details: event.target.value }))} />
              </label>
              <div className="pet-form-actions">
                <button type="submit" className="admin-primary-button" disabled={savingRecord}>
                  {savingRecord ? "Saving..." : editingRecordId ? "Update record" : "Add record"}
                </button>
                {editingRecordId && (
                  <button type="button" className="admin-secondary-button" onClick={() => {
                    setEditingRecordId("");
                    setRecordForm(emptyRecord);
                  }}>Cancel edit</button>
                )}
              </div>
            </form>
            <div className="pet-history-list">
              {records.length === 0 ? (
                <p className="admin-empty">No health records saved for this pet.</p>
              ) : records.map(record => (
                <article className="pet-history-record" key={record.id}>
                  <div className="pet-history-record-heading">
                    <div>
                      <span className={`pet-record-type type-${record.record_type}`}>{record.record_type}</span>
                      <strong>{record.title}</strong>
                    </div>
                    <button type="button" className="admin-secondary-button" onClick={() => editRecord(record)}>Edit</button>
                  </div>
                  <p>{String(record.record_date).slice(0, 10)}{record.next_due_date ? ` · Next due ${String(record.next_due_date).slice(0, 10)}` : ""}</p>
                  {record.details && <p>{record.details}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

export default Pets;
