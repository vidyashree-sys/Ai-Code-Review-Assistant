import { Navbar, Nav, Container } from 'react-bootstrap';

function MyNavbar() {
  return (
    <Navbar bg="dark" variant="dark" expand="lg" className="border-bottom border-secondary">
      <Container fluid className="px-4">
        <Navbar.Brand href="#home" className="fw-bold text-info">
          AI CodeReviewer
        </Navbar.Brand>
        <Nav className="ms-auto">
          <Nav.Link href="#login" className="text-secondary">Login</Nav.Link>
          <Nav.Link href="#register" className="text-secondary">Register</Nav.Link>
        </Nav>
      </Container>
    </Navbar>
  );
}

export default MyNavbar;