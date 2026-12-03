package au.gov.ga.egis.erml.wps;

import java.util.logging.Logger;

import org.geoserver.wps.jts.SpringBeanProcessFactory;
import org.geotools.util.logging.Logging;

/**
 * Publishes the Spring beans implementing {@link ErmlProcess} under the {@code erml} namespace. A class
 * of its own (rather than a second SpringBeanProcessFactory bean) because GeoServer's WPS settings
 * group processes by factory class.
 */
public class ErmlProcessFactory extends SpringBeanProcessFactory {
    private static final Logger LOGGER = Logging.getLogger(ErmlProcessFactory.class);

    public ErmlProcessFactory() {
        super("ERML test bed processes", "erml", ErmlProcess.class);
        LOGGER.info("ERML test bed WPS processes registered (namespace erml)");
    }
}
