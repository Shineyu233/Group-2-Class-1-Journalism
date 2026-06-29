import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { Header } from './components/Header';
import { Home } from './pages/Home';
import { CompetitionList } from './pages/CompetitionList';
import { CompetitionDetail } from './pages/CompetitionDetail';
import { TeamSquare } from './pages/TeamSquare';
import { CreateTeam } from './pages/CreateTeam';
import { Profile } from './pages/Profile';
import { Messages } from './pages/Messages';
import { UserSpace } from './pages/UserSpace';
import { CreateCompetition } from './pages/CreateCompetition';
import { AdminDataSync } from './pages/AdminDataSync';
import { UniversityList } from './pages/UniversityList';
import { UniversityZone } from './pages/UniversityZone';
import { Login } from './pages/Login';
import './styles/index.css';

function App() {
  return (
    <HashRouter>
      <div className="min-h-screen bg-gray-50">
        <Header />
        <main className="pt-16">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/competitions" element={<CompetitionList />} />
            <Route path="/competition/:id" element={<CompetitionDetail />} />
            <Route path="/teams" element={<TeamSquare />} />
            <Route path="/create-team" element={<CreateTeam />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/user/:userId" element={<UserSpace />} />
            <Route path="/create-competition" element={<CreateCompetition />} />
            <Route path="/admin/sync" element={<AdminDataSync />} />
            <Route path="/universities" element={<UniversityList />} />
            <Route path="/university/:universityId" element={<UniversityZone />} />
            <Route path="/login" element={<Login />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}

export default App;
