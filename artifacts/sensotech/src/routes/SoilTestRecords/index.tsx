import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@clerk/react";

interface SoilTestRecord {
  id: number;
  farmName: string;
  nitrogen: string;
  phosphorus: string;
  potassium: string;
  moisture: string;
  temperature: string;
  ph: string;
  ec: string;
  measuredAt: string;
  createdAt: string;
}

const fields = [
  { key: "nitrogen", label: "Nitrogen (N)", unit: "mg/kg" },
  { key: "phosphorus", label: "Phosphorus (P)", unit: "mg/kg" },
  { key: "potassium", label: "Potassium (K)", unit: "mg/kg" },
  { key: "moisture", label: "Moisture", unit: "%" },
  { key: "temperature", label: "Temperature", unit: "°C" },
  { key: "ph", label: "pH", unit: "" },
  { key: "ec", label: "EC", unit: "µS/cm" },
] as const;

type FormValues = {
  farmName: string;
  measuredAt: string;
  nitrogen: string;
  phosphorus: string;
  potassium: string;
  moisture: string;
  temperature: string;
  ph: string;
  ec: string;
};

const emptyForm: FormValues = {
  farmName: "",
  measuredAt: new Date().toISOString().slice(0, 16),
  nitrogen: "",
  phosphorus: "",
  potassium: "",
  moisture: "",
  temperature: "",
  ph: "",
  ec: "",
};

export default function SoilTestRecords() {
  const { getToken } = useAuth();

  const [records, setRecords] = useState<SoilTestRecord[]>([]);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const request = useCallback(
    async (url: string, options: RequestInit = {}) => {
      const token = await getToken();

      if (!token) {
        throw new Error("Session expired. Please sign in again.");
      }

      const response = await fetch(url, {
        ...options,
        credentials: "include",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.error || "Request failed");
      }

      return data;
    },
    [getToken],
  );

  const loadRecords = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await request("/api/soil-test-records");
      setRecords(data.records || []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load records",
      );
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    void loadRecords();
  }, [loadRecords]);

  const handleChange = (key: keyof FormValues, value: string) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setMessage("");

      const payload = {
        ...form,
        measuredAt: new Date(form.measuredAt).toISOString(),
      };

      const isEditing = editingId !== null;

      await request(
        isEditing
          ? `/api/soil-test-records/${editingId}`
          : "/api/soil-test-records",
        {
          method: isEditing ? "PUT" : "POST",
          body: JSON.stringify(payload),
        },
      );

      setMessage(isEditing ? "Record updated successfully." : "Record saved successfully.");
      resetForm();
      await loadRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save record");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (record: SoilTestRecord) => {
    setEditingId(record.id);

    setForm({
      farmName: record.farmName,
      measuredAt: new Date(record.measuredAt).toISOString().slice(0, 16),
      nitrogen: record.nitrogen,
      phosphorus: record.phosphorus,
      potassium: record.potassium,
      moisture: record.moisture,
      temperature: record.temperature,
      ph: record.ph,
      ec: record.ec,
    });

    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this soil test record?")) return;

    try {
      setError("");
      setMessage("");

      await request(`/api/soil-test-records/${id}`, {
        method: "DELETE",
      });

      setMessage("Record deleted successfully.");
      await loadRecords();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete record");
    }
  };

  return (
    <main className="min-h-screen bg-[#061306] px-4 py-8 text-green-50 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="text-sm font-medium uppercase tracking-widest text-green-400">
            SENSOTECH · Phase 2
          </p>
          <h1 className="mt-2 text-3xl font-bold">
            Soil Test Records
          </h1>
          <p className="mt-2 text-sm text-green-200/70">
            Save and manage your 7-in-1 soil sensor readings.
          </p>
        </header>

        {error && (
          <div className="mb-5 rounded-xl border border-red-800 bg-red-950/40 p-4 text-sm text-red-200">
            {error}
          </div>
        )}

        {message && (
          <div className="mb-5 rounded-xl border border-green-800 bg-green-950/40 p-4 text-sm text-green-200">
            {message}
          </div>
        )}

        <section className="mb-8 rounded-2xl border border-green-900/70 bg-[#0b200c] p-5 sm:p-7">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">
                {editingId ? "Edit Soil Test" : "New Soil Test"}
              </h2>
              <p className="mt-1 text-sm text-green-200/60">
                Enter readings from your 7-in-1 sensor.
              </p>
            </div>

            {editingId !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-green-800 px-4 py-2 text-sm hover:bg-green-900"
              >
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div className="mb-6 grid gap-4 sm:grid-cols-2">
              <label className="text-sm text-green-200">
                Farm Name
                <input
                  required
                  value={form.farmName}
                  onChange={(e) => handleChange("farmName", e.target.value)}
                  placeholder="Enter farm name"
                  className="mt-2 w-full rounded-xl border border-green-800 bg-[#061306] px-4 py-3 text-white outline-none focus:border-green-400"
                />
              </label>

              <label className="text-sm text-green-200">
                Test Date & Time
                <input
                  required
                  type="datetime-local"
                  value={form.measuredAt}
                  onChange={(e) => handleChange("measuredAt", e.target.value)}
                  className="mt-2 w-full rounded-xl border border-green-800 bg-[#061306] px-4 py-3 text-white outline-none focus:border-green-400"
                />
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map((field) => (
                <label key={field.key} className="text-sm text-green-200">
                  {field.label}
                  {field.unit && (
                    <span className="ml-1 text-green-400">
                      ({field.unit})
                    </span>
                  )}
                  <input
                    required
                    type="number"
                    step="any"
                    value={form[field.key]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    placeholder={`Enter ${field.label}`}
                    className="mt-2 w-full rounded-xl border border-green-800 bg-[#061306] px-4 py-3 text-white outline-none focus:border-green-400"
                  />
                </label>
              ))}
            </div>

            <button
              type="submit"
              disabled={saving}
              className="mt-6 rounded-xl bg-green-600 px-6 py-3 font-semibold text-white transition hover:bg-green-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Record"
                  : "Save Soil Test"}
            </button>
          </form>
        </section>

        <section className="rounded-2xl border border-green-900/70 bg-[#0b200c] p-5 sm:p-7">
          <div className="mb-6 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold">Saved Records</h2>
              <p className="mt-1 text-sm text-green-200/60">
                {records.length} soil test records
              </p>
            </div>

            <button
              onClick={() => void loadRecords()}
              className="rounded-lg border border-green-800 px-4 py-2 text-sm hover:bg-green-900"
            >
              Refresh
            </button>
          </div>

          {loading ? (
            <p className="py-8 text-center text-green-200/60">
              Loading records...
            </p>
          ) : records.length === 0 ? (
            <p className="py-8 text-center text-green-200/60">
              No soil test records yet. Save your first test above.
            </p>
          ) : (
            <div className="space-y-4">
              {records.map((record) => (
                <article
                  key={record.id}
                  className="rounded-xl border border-green-900 bg-[#071707] p-4"
                >
                  <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">{record.farmName}</h3>
                      <p className="mt-1 text-xs text-green-200/60">
                        {new Date(record.measuredAt).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(record)}
                        className="rounded-lg border border-green-700 px-3 py-2 text-xs hover:bg-green-900"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => void handleDelete(record.id)}
                        className="rounded-lg border border-red-900 px-3 py-2 text-xs text-red-300 hover:bg-red-950"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                    {fields.map((field) => (
                      <div
                        key={field.key}
                        className="rounded-lg bg-green-950/50 p-3"
                      >
                        <p className="text-xs text-green-300/70">
                          {field.label}
                        </p>
                        <p className="mt-1 font-semibold">
                          {record[field.key]}
                        </p>
                      </div>
                    ))}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}