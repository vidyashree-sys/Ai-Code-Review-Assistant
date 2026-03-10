import { Nav } from 'react-bootstrap';

function Sidebar() {
  return (
    <div className="bg-dark text-white vh-100 p-3 border-end border-secondary" style={{ width: '100%' }}>
      <h5 className="text-info mb-4 mt-2">Files & History</h5>
      <Nav defaultActiveKey="/home" className="flex-column">
        <Nav.Link href="#" className="text-white mb-2 py-2 px-3 rounded hover-effect">
          📄 index.js
        </Nav.Link>
        <Nav.Link href="#" className="text-white mb-2 py-2 px-3 rounded">
          📄 server.js
        </Nav.Link>
        <Nav.Link href="#" className="text-white mb-2 py-2 px-3 rounded">
          📄 auth.js
        </Nav.Link>
        <hr className="bg-secondary" />
        <p className="small text-muted ps-3">Recent Reviews</p>
      </Nav>
    </div>
  );
}

export default Sidebar;