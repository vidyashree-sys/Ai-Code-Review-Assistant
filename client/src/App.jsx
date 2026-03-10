import { useState } from 'react';
// Check this line carefully - Button and Spinner MUST be here!
import { Container, Row, Col, Form, Button, Spinner } from 'react-bootstrap';
import MyNavbar from './components/MyNavbar';
import Sidebar from './components/Sidebar';
import EditorComponent from './components/EditorComponent';

function App() {
  const [language, setLanguage] = useState('javascript');
  const [code, setCode] = useState('// Paste your code here for review...');
  const [loading, setLoading] = useState(false);

  const handleReviewClick = () => {
    setLoading(true);
    console.log("Reviewing:", { language, code });

    // Fake delay to show the spinner working
    setTimeout(() => {
      setLoading(false);
      alert("Review complete! Check console for details.");
    }, 2000);
  };

  return (
    <div className="bg-dark min-vh-100 text-white overflow-hidden">
      <MyNavbar />
      
      <Container fluid className="p-0">
        <Row className="g-0">
          {/* Sidebar */}
          <Col md={2} sm={3}>
            <Sidebar />
          </Col>

          {/* Main Content */}
          <Col md={10} sm={9} className="p-4 d-flex flex-column" style={{ height: 'calc(100vh - 56px)' }}>
            
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h2 className="text-info">AI Code Reviewer</h2>
              
              <Form.Select 
                style={{ width: '180px' }} 
                className="bg-secondary text-white border-0"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
              >
                <option value="javascript">JavaScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
                <option value="cpp">C++</option>
              </Form.Select>
            </div>

            {/* Editor Area - This takes all remaining space */}
            <div className="flex-grow-1 mb-3" style={{ minHeight: '300px' }}>
              <EditorComponent 
                language={language} 
                value={code} 
                onChange={(val) => setCode(val)} 
              />
            </div>

            {/* Review Button Area */}
            <div className="d-flex justify-content-end pb-3">
              <Button 
                variant="info" 
                size="lg" 
                className="fw-bold px-5 shadow"
                onClick={handleReviewClick}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Analyzing...
                  </>
                ) : (
                  'Review Code'
                )}
              </Button>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
}

export default App;