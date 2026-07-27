import { Redirect, Route } from 'react-router-dom';
import { IonApp, IonRouterOutlet, setupIonicReact } from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';

// Vistas / Páginas de tu aplicación
import Login from './pages/Login';
import Bienvenida from './pages/Bienvenida';
import Registro from './pages/Registro';
import Mensaje from './pages/mensaje'; 
import Home from './pages/Home';
import CategoryProducts from './pages/CategoryProducts';
import AddProduct from './pages/AddProduct';
import Ventas from './pages/Ventas';       // 👈 Vista principal de Ventas
import CorteCaja from './pages/CorteCaja'; // 👈 Vista para el Corte de Caja
import Alertas from './pages/Alertas';     // 👈 Vista de Alertas (Añadido)

import '@ionic/react/css/core.css';

/* Basic CSS for apps built with Ionic */
import '@ionic/react/css/normalize.css';
import '@ionic/react/css/structure.css';
import '@ionic/react/css/typography.css';

/* Optional CSS utils that can be commented out */
import '@ionic/react/css/padding.css';
import '@ionic/react/css/float-elements.css';
import '@ionic/react/css/text-alignment.css';
import '@ionic/react/css/text-transformation.css';
import '@ionic/react/css/flex-utils.css';
import '@ionic/react/css/display.css';

/* Ionic Dark Mode */
import '@ionic/react/css/palettes/dark.system.css';

/* Theme variables */
import './theme/variables.css';

setupIonicReact();

const App: React.FC = () => (
  <IonApp>
    <IonReactRouter>
      <IonRouterOutlet>
        {/* 1. Ruta para la pantalla de Bienvenida */}
        <Route exact path="/bienvenida">
          <Bienvenida />
        </Route>

        {/* 2. Ruta para login */}
        <Route exact path="/login">
          <Login />
        </Route>

        {/* 3. Ruta para la pantalla de Mensaje */}
        <Route exact path="/mensaje">
          <Mensaje />
        </Route>

        {/* 4. Ruta para el Home / Módulos principales */}
        <Route exact path="/home">
          <Home />
        </Route>

        {/* 5. Ruta para ver productos filtrados por categoría */}
        <Route exact path="/category/:categoryId">
          <CategoryProducts />
        </Route>

        {/* 6. Ruta para el botón Agregar producto */}
        <Route exact path="/agregar">
          <AddProduct />
        </Route>

        {/* 7. Ruta para el módulo de Ventas */}
        <Route exact path="/ventas">
          <Ventas />
        </Route>

        {/* 8. Ruta para el Corte de Caja */}
        <Route exact path="/corte">
          <CorteCaja />
        </Route>

        {/* 9. Ruta para el módulo de Alertas */}
        <Route exact path="/alertas">
          <Alertas />
        </Route>

        {/* 10. Ruta para registro */}
        <Route exact path="/registro">
          <Registro />
        </Route>

        {/* 11. Redirección por defecto al abrir la App */}
        <Route exact path="/">
          <Redirect to="/login" />
        </Route>
      </IonRouterOutlet>
    </IonReactRouter>
  </IonApp>
);

export default App;