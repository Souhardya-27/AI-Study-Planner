import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import DashboardLayout from "./layouts/DashboardLayout";

import Dashboard from "./pages/Dashboard";
import StudyPlan from "./pages/StudyPlan";
import Calendar from "./pages/Calendar";
import Progress from "./pages/Progress";
import AiCoach from "./pages/AiCoach";
import Settings from "./pages/Settings";

function Placeholder({ title }) {
  return (
    <div className="placeholder-page">
      <h2>{title}</h2>
      <p>
        This StudyPilot module is coming next.
      </p>
    </div>
  );
}


export default function App() {

  return (
    <BrowserRouter>

      <Routes>

        <Route
          element={
            <DashboardLayout />
          }
        >

          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          <Route
            path="/study-plan"
            element={<StudyPlan />}
          />

          <Route
            path="/calendar"
            element={<Calendar />}
          />

          <Route
            path="/progress"
            element={<Progress />}
          />

          <Route
            path="/ai-coach"
            element={<AiCoach />}
          />

          <Route
            path="/settings"
            element={<Settings />}
          />

        </Route>


        <Route
          path="/"
          element={
            <Navigate
              to="/dashboard"
              replace
            />
          }
        />

      </Routes>

    </BrowserRouter>
  );
}


// function App() {
//   return (
//     <div
//       style={{
//         minHeight: "100vh",
//         display: "flex",
//         alignItems: "center",
//         justifyContent: "center",
//         background: "#080b12",
//         color: "#ffffff",
//         fontFamily: "Arial, sans-serif",
//       }}
//     >
//       <div style={{ textAlign: "center" }}>
//         <h1>StudyPilot AI</h1>

//         <p>
//           React frontend is working successfully.
//         </p>
//       </div>
//     </div>
//   );
// }

// export default App;