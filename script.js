const API_KEY = "579b464db66ec23bdd000001cdd3946e44ce4aad7209ff7b23ac571b";
const RESOURCE_ID = "ee03643a-ee4c-48c2-ac30-9f2ff26ab722"; // verified dataset

function App() {
  const [states, setStates] = React.useState([]);
  const [districts, setDistricts] = React.useState([]);
  const [selectedState, setSelectedState] = React.useState("");
  const [selectedDistrict, setSelectedDistrict] = React.useState("");
  const [data, setData] = React.useState(null);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(null);

  // Step 1: Fetch initial data (default GUJARAT)
  React.useEffect(() => {
    async function fetchInitial() {
      try {
        const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?api-key=${API_KEY}&format=json&limit=1000&filters[state_name]=GUJARAT`;
        const res = await fetch(url);
        const json = await res.json();

        if (json.records && json.records.length > 0) {
          const allStates = [...new Set(json.records.map(r => r.state_name))].sort();
          const allDistricts = [...new Set(json.records.map(r => r.district_name))].sort();
          setStates(allStates);
          setDistricts(allDistricts);
          setError(null);
        } else {
          setError("No data found in this dataset.");
        }
      } catch (err) {
        console.error(err);
        setError("Failed to load available states. Try again later.");
      }
    }
    fetchInitial();
  }, []);

  // Step 2: Auto-fetch when district changes
  React.useEffect(() => {
    if (selectedDistrict) {
      fetchDistrictData(selectedDistrict);
    }
  }, [selectedDistrict]);

  const fetchDistrictData = async (district) => {
    setLoading(true);
    try {
      const url = `https://api.data.gov.in/resource/${RESOURCE_ID}?api-key=${API_KEY}&format=json&filters[district_name]=${encodeURIComponent(district)}`;
      const res = await fetch(url);
      const json = await res.json();

      if (json.records && json.records.length > 0) {
        const record = json.records[0];
        const newData = {
          workers: parseInt(record.Total_No_of_Active_Workers || 0),
          households: parseInt(record.Total_Households_Worked || 0),
          expenditure: Math.round(parseFloat(record.Total_Exp || 0)),
        };
        setData(newData);
        setError(null);

        // 🔊 Speak the data aloud
        const message = new SpeechSynthesisUtterance(
          `In ${district}, there are ${newData.workers.toLocaleString()} active workers, ${newData.households.toLocaleString()} households worked, and total expenditure is ${newData.expenditure.toLocaleString()} rupees.`
        );
        message.lang = "en-IN";
        speechSynthesis.speak(message);

      } else {
        setError("No data found for this district.");
        setData(null);
      }
    } catch (err) {
      console.error(err);
      setError("Failed to fetch data. Please try again later.");
      setData(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h2>📊 MGNREGA District Dashboard</h2>

      {/* State Dropdown */}
      <select
        value={selectedState}
        onChange={(e) => setSelectedState(e.target.value)}
      >
        <option value="">Select State</option>
        {states.map((s) => (
          <option key={s}>{s}</option>
        ))}
      </select>

      {/* District Dropdown */}
      {districts.length > 0 && (
        <select
          value={selectedDistrict}
          onChange={(e) => setSelectedDistrict(e.target.value)}
        >
          <option value="">Select District</option>
          {districts.map((d) => (
            <option key={d}>{d}</option>
          ))}
        </select>
      )}

      {/* Messages */}
      {loading && <p>Loading district data...</p>}
      {error && <p style={{ color: "red" }}>{error}</p>}

      {/* Dashboard */}
      {data && !loading && (
        <div className="dashboard">
          <div className="card">
            <div className="title">Active Workers</div>
            <div className="value">{data.workers.toLocaleString()}</div>
          </div>
          <div className="card">
            <div className="title">Households Worked</div>
            <div className="value">{data.households.toLocaleString()}</div>
          </div>
          <div className="card large-card">
            <div className="title">Total Expenditure (₹)</div>
            <div className="value">{data.expenditure.toLocaleString()}</div>
          </div>
        </div>
      )}
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<App />);

// why total expenditure is not coming without decimal point 