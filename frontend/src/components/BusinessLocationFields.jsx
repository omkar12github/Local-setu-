import { useEffect, useState } from "react";
import { districts } from "../state/districts.js";

const API_URL = (
    import.meta.env.VITE_API_URL ||
    "http://127.0.0.1:8001/api"
).replace(/\/+$/, "");

export default function BusinessLocationFields({
    initial = {},
    onDistrictChange,
    prefix = "business",
    groupClass = "form-group",
}) {
    const [district, setDistrict] = useState(initial.district || "");
    const [town, setTown] = useState(initial.town || "");
    const [locality, setLocality] = useState(initial.locality || "");

    const [towns, setTowns] = useState([]);
    const [localities, setLocalities] = useState([]);

    useEffect(() => {
        setLocalities([]);

        if (!district) {
            setTowns([]);
            return;
        }

        const controller = new AbortController();

        const timer = setTimeout(async () => {
            try {
                const params = new URLSearchParams({
                    district,
                    town,
                });

                const response = await fetch(
                    `${API_URL}/businesses/public/locations/?${params}`,
                    { signal: controller.signal }
                );

                if (!response.ok) return;

                const data = await response.json();

                if (!controller.signal.aborted) {
                    setTowns(data.towns || []);
                    setLocalities(data.localities || []);
                }
            } catch {
                // Manual location entry remains available.
            }
        }, 250);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [district, town]);

    return (
        <>
            <div className={groupClass}>
                <label htmlFor={`${prefix}-district`}>
                    District *
                </label>

                <select
                    id={`${prefix}-district`}
                    name="district"
                    value={district}
                    onChange={event => {
                        setDistrict(event.target.value);
                        onDistrictChange?.(event.target.value);
                        setTown("");
                        setLocality("");
                        setTowns([]);
                        setLocalities([]);
                    }}
                    required
                >
                    <option value="">Select district</option>

                    {districts.map(item => (
                        <option key={item} value={item}>
                            {item}
                        </option>
                    ))}
                </select>
            </div>

            <div className={groupClass}>
                <label htmlFor={`${prefix}-town`}>
                    Town / City / Village *
                </label>

                <input
                    id={`${prefix}-town`}
                    name="town"
                    list={`${prefix}-town-options`}
                    value={town}
                    onChange={event => {
                        setTown(event.target.value);
                        setLocality("");
                        setLocalities([]);
                    }}
                    placeholder="Select or enter town"
                    maxLength={100}
                    required
                />

                <datalist id={`${prefix}-town-options`}>
                    {towns.map(item => (
                        <option key={item} value={item} />
                    ))}
                </datalist>
            </div>

            <div className={groupClass}>
                <label htmlFor={`${prefix}-locality`}>
                    Locality / Area
                </label>

                <input
                    id={`${prefix}-locality`}
                    name="locality"
                    list={`${prefix}-locality-options`}
                    value={locality}
                    onChange={event => setLocality(event.target.value)}
                    placeholder="Enter neighbourhood or locality"
                    maxLength={100}
                />

                <datalist id={`${prefix}-locality-options`}>
                    {localities.map(item => (
                        <option key={item} value={item} />
                    ))}
                </datalist>
            </div>
        </>
    );
}
